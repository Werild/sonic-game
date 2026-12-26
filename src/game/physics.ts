import * as THREE from 'three';
import {
  EnemyEntity,
  GrindRail,
  MovementState,
  PlayableCharacterId,
  SolidCollider,
  VerticalSurface,
} from './types';
import { groundHeightAt, renderedGroundHeightAt, renderedGroundNormalAt } from './world';
import { soundEngine } from './audio';

export interface InputState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  analogX?: number;
  analogY?: number;
  jumpPressed: boolean;
  jumpHeld: boolean;
  boostHeld: boolean;
  boostPressed: boolean;
  attackPressed: boolean;
  cyloopHeld: boolean;
  stompPressed: boolean;
  abilityPressed: boolean;
  superPressed: boolean;
  interactPressed: boolean;
}

export interface CyloopEvent {
  center: THREE.Vector3;
  radius: number;
}

export interface HomingTarget {
  pos: THREE.Vector3;
  enemy?: EnemyEntity;
  label: string;
}

// Pre-allocated scratch math objects (Zero GC in render loop)
const _up = new THREE.Vector3(0, 1, 0);
const _camForward = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _wishDir = new THREE.Vector3();
const _horizVel = new THREE.Vector3();
const _groundNorm = new THREE.Vector3();
const _wallRight = new THREE.Vector3();
const _wallUp = new THREE.Vector3();
const _targetQuat = new THREE.Quaternion();
const _lookMat = new THREE.Matrix4();
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vC = new THREE.Vector3();
const _vD = new THREE.Vector3();
const _vE = new THREE.Vector3();
const _loopBankQuat = new THREE.Quaternion();
const _fwdZAxis = new THREE.Vector3(0, 0, 1);

export class CharacterPhysics {
  public position = new THREE.Vector3(0, groundHeightAt(0, 48), 48);
  public velocity = new THREE.Vector3(0, 0, 0);
  public facingYaw = Math.PI; // facing -Z toward monoliths
  public orientation = new THREE.Quaternion();
  public bankAngle = 0;

  public grounded = true;
  public movementState: MovementState = 'idle';
  public speed = 0;
  public isSkidding = false;
  public justLandedImpact = 0;

  // Boost & Air Boost
  public boostEnergy = 100;
  public maxBoostEnergy = 100;
  public boostSpeedMult = 1;
  public boostExhausted = false;
  public isBoosting = false;
  public airBoostTimer = 0;
  public canAirBoost = true;
  public airBoostCooldown = 0;

  // Super Form & Unique Character Abilities
  public isSuperForm = false;
  public characterId: PlayableCharacterId = 'sonic';
  public abilityStamina = 100;
  public readonly abilityMaxStamina = 100;
  public abilityFatigued = false;
  public abilityActive = false;
  public parryTimer = 0;
  public abilityCooldown = 0;
  public abilityBurstTimer = 0;
  public blazeDoubleJumpAvailable = true;
  public dropDashCharged = false;

  // Wall Running (Vertical Surface)
  public activeWall: VerticalSurface | null = null;
  public wallNormal = new THREE.Vector3(0, 0, 1);
  public wallClimbVel = 0;
  public wallLatVel = 0;
  public wallDetachCooldown = 0;

  // Grind Rail
  public activeRail: GrindRail | null = null;
  public railT = 0;
  public railDir = 1;
  public railSpeed = 0;
  public railCooldown = 0;

  // Homing Attack & Combat
  public homingTarget: HomingTarget | null = null;
  public activeHomingEnemy: EnemyEntity | null = null;
  public homingTimer = 0;
  public invulnTimer = 0;
  public coyoteTimer = 0;
  public jumpBufferTimer = 0;
  public springTimer = 0;

  // Cyloop Trail
  public cyloopPoints: THREE.Vector3[] = [];
  public cyloopActive = false;

  // Deep Water Submersion, Water Running & 2D Projection Mode
  public inWater = false;
  public waterSkimming = false;
  public is2DMode = false;
  public laneX = 0;

  // Calibrated Sonic Frontiers Grounded Physics Constants
  public readonly BASE_RUN_SPEED = 26;
  public readonly BOOST_RUN_SPEED = 48;
  public readonly SUPER_BOOST_SPEED = 52;
  public readonly GRAVITY = 50;
  public readonly JUMP_IMPULSE = 18.5;
  public readonly WALL_ATTACH_MIN_SPEED = 16.5;

  // Dynamic Terrain Samplers (Kronos Island vs Cyber Space Levels)
  public isCyberSpace = false;
  private sampleGroundHeight: (x: number, z: number, curY?: number, prevY?: number) => number = (x, z) =>
    renderedGroundHeightAt(x, z);
  private sampleGroundNormal: (x: number, z: number, target?: THREE.Vector3) => THREE.Vector3 = (x, z, t) =>
    renderedGroundNormalAt(x, z, t);

  public setTerrainSamplers(
    isCyber: boolean,
    heightFn: (x: number, z: number, curY?: number, prevY?: number) => number,
    normalFn: (x: number, z: number, target?: THREE.Vector3) => THREE.Vector3
  ): void {
    this.isCyberSpace = isCyber;
    this.sampleGroundHeight = heightFn;
    this.sampleGroundNormal = normalFn;
  }

  public set2DMode(active: boolean, laneX = 0): void {
    this.is2DMode = active;
    this.laneX = laneX;
    if (active) {
      this.velocity.x = 0;
    }
  }

  public resetPosition(x = 0, z = 48, yaw = Math.PI): void {
    const startY = this.sampleGroundHeight(x, z, 20);
    this.position.set(x, startY > -30 ? startY : 2, z);
    this.velocity.set(0, 0, 0);
    this.facingYaw = yaw;
    this.grounded = true;
    this.inWater = false;
    this.waterSkimming = false;
    this.activeWall = null;
    this.activeRail = null;
    this.airBoostTimer = 0;
    this.homingTimer = 0;
    this.springTimer = 0;
    this.isSkidding = false;
    this.justLandedImpact = 0;
    this.cyloopPoints.length = 0;
    this.abilityStamina = 100;
    this.abilityFatigued = false;
    this.abilityActive = false;
    this.parryTimer = 0;
    this.abilityCooldown = 0;
    this.abilityBurstTimer = 0;
    this.blazeDoubleJumpAvailable = true;
    this.dropDashCharged = false;
  }

  public triggerSpringLaunch(impulse: THREE.Vector3, springPos: THREE.Vector3): void {
    this.activeWall = null;
    this.activeRail = null;
    this.grounded = false;
    this.waterSkimming = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.airBoostTimer = 0;
    this.isBoosting = false;
    this.canAirBoost = true;
    this.springTimer = 0.78;
    // Lift cleanly off the pad/floor so ground adhesion never snaps Sonic back down
    this.position.y = Math.max(this.position.y, springPos.y + 0.65);

    const curHoriz = Math.hypot(this.velocity.x, this.velocity.z);
    const impHoriz = Math.hypot(impulse.x, impulse.z);
    if (impHoriz > 1) {
      const outHoriz = Math.max(impHoriz, Math.min(curHoriz, 48));
      const dirX = impulse.x / impHoriz;
      const dirZ = impulse.z / impHoriz;
      this.velocity.set(dirX * outHoriz, impulse.y, dirZ * outHoriz);
      this.facingYaw = Math.atan2(dirX, dirZ);
    } else {
      this.velocity.y = impulse.y;
    }
  }

  public update(
    dt: number,
    input: InputState,
    cameraYaw: number,
    verticalSurfaces: VerticalSurface[],
    solidColliders: SolidCollider[],
    grindRails: GrindRail[],
    enemies: EnemyEntity[],
    onCyloop: (ev: CyloopEvent) => void,
    onBoostTrigger: (isAir: boolean) => void,
    onHomingImpact: (enemy: EnemyEntity) => void
  ): void {
    const safeDt = Math.min(dt, 0.04);
    this.justLandedImpact = 0;
    this.isSkidding = false;

    if (this.invulnTimer > 0) this.invulnTimer -= safeDt;
    if (this.wallDetachCooldown > 0) this.wallDetachCooldown -= safeDt;
    if (this.railCooldown > 0) this.railCooldown -= safeDt;
    if (this.airBoostCooldown > 0) this.airBoostCooldown -= safeDt;
    if (this.springTimer > 0) this.springTimer -= safeDt;
    if (this.parryTimer > 0) this.parryTimer = Math.max(0, this.parryTimer - safeDt);
    if (this.abilityCooldown > 0) this.abilityCooldown = Math.max(0, this.abilityCooldown - safeDt);
    if (this.abilityBurstTimer > 0) this.abilityBurstTimer = Math.max(0, this.abilityBurstTimer - safeDt);

    if (input.jumpPressed) this.jumpBufferTimer = 0.14;
    else if (this.jumpBufferTimer > 0) this.jumpBufferTimer -= safeDt;

    if (this.grounded) {
      this.coyoteTimer = 0.14;
      this.canAirBoost = true;
      this.blazeDoubleJumpAvailable = true;
      this.abilityActive = false;
      const regenRate = this.abilityFatigued ? 18 : 36;
      this.abilityStamina = Math.min(this.abilityMaxStamina, this.abilityStamina + regenRate * safeDt);
      if (this.abilityFatigued && this.abilityStamina >= 25) {
        this.abilityFatigued = false;
      }
    } else if (this.coyoteTimer > 0) {
      this.coyoteTimer -= safeDt;
    }

    // Passive boost recharge (respects upgraded max energy)
    const passiveRegen = this.isSuperForm ? 34 : this.grounded ? 8 : 3;
    if (!this.isBoosting && this.airBoostTimer <= 0) {
      // Do not recharge silently while user is stubbornly holding Shift on empty tank
      const rechargeScale = this.boostExhausted && input.boostHeld ? 0.45 : 1.0;
      this.boostEnergy = Math.min(this.maxBoostEnergy, this.boostEnergy + passiveRegen * rechargeScale * safeDt);
    }
    if (
      this.boostExhausted &&
      ((!input.boostHeld && !input.boostPressed && this.boostEnergy >= 8) ||
        this.boostEnergy >= (this.isSuperForm ? 10 : 25))
    ) {
      this.boostExhausted = false;
    }

    // Build camera-relative wish direction in XZ (or strict Z track axis in 2D mode)
    let moveX = (input.right ? 1 : 0) - (input.left ? 1 : 0) + (input.analogX || 0);
    let moveZ = (input.forward ? 1 : 0) - (input.backward ? 1 : 0) + (input.analogY || 0);
    moveX = THREE.MathUtils.clamp(moveX, -1, 1);
    moveZ = THREE.MathUtils.clamp(moveZ, -1, 1);

    if (this.is2DMode) {
      // In 2D side view (+X camera), D/Right moves forward (-Z), A/Left moves backward (+Z)
      // Allow W as optional forward boost assist only if A/D aren't held
      const axis2D = Math.abs(moveX) > 0.08 ? moveX : 0;
      moveX = axis2D;
      moveZ = 0;
    }

    _camForward.set(-Math.sin(cameraYaw), 0, -Math.cos(cameraYaw)).normalize();
    _camRight.set(Math.cos(cameraYaw), 0, -Math.sin(cameraYaw)).normalize();

    const inputMag = THREE.MathUtils.clamp(Math.hypot(moveX, moveZ), 0, 1);
    _wishDir.set(0, 0, 0);
    if (this.is2DMode) {
      if (Math.abs(moveX) > 0.08) {
        _wishDir.set(0, 0, -Math.sign(moveX));
      }
    } else if (inputMag > 0.08) {
      _wishDir.addScaledVector(_camForward, moveZ);
      _wishDir.addScaledVector(_camRight, moveX);
      _wishDir.normalize();
    }
    const hasMoveInput = this.is2DMode ? Math.abs(moveX) > 0.08 : inputMag > 0.08;

    // 1. Update Homing Target Lock-on
    this.findHomingTarget(enemies);

    if (
      (input.attackPressed || (input.jumpPressed && !this.grounded && !this.activeWall && !this.activeRail)) &&
      this.homingTarget &&
      this.homingTimer <= 0
    ) {
      this.activeWall = null;
      this.activeRail = null;
      this.airBoostTimer = 0;
      this.homingTimer = 0.52;
      this.activeHomingEnemy = this.homingTarget.enemy || null;
      soundEngine.playBoost(true);
    }

    // 2. Active Homing Dash
    if (this.homingTimer > 0 && this.activeHomingEnemy && this.activeHomingEnemy.alive) {
      this.homingTimer -= safeDt;
      _vA.copy(this.activeHomingEnemy.position);
      _vA.y += this.activeHomingEnemy.height * 0.52;
      _vB.subVectors(_vA, this.position);
      const dist = _vB.length();
      if (dist < this.activeHomingEnemy.radius + 1.35) {
        this.homingTimer = 0;
        this.velocity.set(0, 15.5, 0);
        this.grounded = false;
        this.canAirBoost = true;
        soundEngine.playHomingHit();
        onHomingImpact(this.activeHomingEnemy);
        this.activeHomingEnemy = null;
      } else {
        _vB.normalize().multiplyScalar(58);
        this.velocity.copy(_vB);
        this.position.addScaledVector(this.velocity, safeDt);
        this.facingYaw = Math.atan2(this.velocity.x, this.velocity.z);
        this.movementState = 'homing';
        this.speed = this.velocity.length();
        this.alignOrientation(_up, safeDt);
        return;
      }
    } else {
      this.homingTimer = 0;
      this.activeHomingEnemy = null;
    }

    // 3. Grind Rail State
    if (this.activeRail) {
      this.updateRailGrind(safeDt, input, onBoostTrigger);
      return;
    }

    if (this.railCooldown <= 0) {
      if (!this.grounded && this.velocity.y < 10) {
        if (this.tryAttachGrindRail(grindRails, false)) {
          return;
        }
      } else if (this.grounded && this.speed > 5.5) {
        if (this.tryAttachGrindRail(grindRails, true)) {
          return;
        }
      }
    }

    // 4. Vertical Surface Running State
    if (this.activeWall) {
      this.updateWallRun(safeDt, input, moveX, moveZ, onBoostTrigger);
      return;
    }

    // 5. Boost & Air Boost Activation (with exhaustion lockout so Shift stops cleanly at 0%)
    const canStartBoost = !this.boostExhausted && this.boostEnergy > 4;
    const canContinueBoost = this.isBoosting && this.boostEnergy > 0.5;
    const wantBoost = (input.boostHeld || input.boostPressed) && (canContinueBoost || canStartBoost);
    if (this.grounded) {
      if (wantBoost && (hasMoveInput || this.speed > 4)) {
        if (!this.isBoosting) {
          soundEngine.playBoost(false);
          onBoostTrigger(false);
        }
        this.isBoosting = true;
        const drain = this.isSuperForm ? 4 : 11;
        this.boostEnergy = Math.max(0, this.boostEnergy - drain * safeDt);
        if (this.boostEnergy <= 0.5) {
          this.boostEnergy = 0;
          this.isBoosting = false;
          this.boostExhausted = true;
        }
      } else {
        this.isBoosting = false;
      }
    } else if (this.isSuperForm) {
      // Super Sonic can hold Shift to boost continuously while flying in mid-air!
      if (wantBoost && (hasMoveInput || this.speed > 2 || input.boostPressed)) {
        if (!this.isBoosting) {
          soundEngine.playBoost(true);
          onBoostTrigger(true);
        }
        this.isBoosting = true;
        this.boostEnergy = Math.max(0, this.boostEnergy - 3.0 * safeDt);
        if (this.boostEnergy <= 0.5) {
          this.boostEnergy = 0;
          this.isBoosting = false;
          this.boostExhausted = true;
        }
      } else if (this.airBoostTimer <= 0) {
        this.isBoosting = false;
      }
    } else {
      if (input.boostPressed && this.canAirBoost && this.airBoostCooldown <= 0 && this.boostEnergy >= 12) {
        this.canAirBoost = false;
        this.airBoostCooldown = 0.25;
        this.airBoostTimer = 0.28;
        this.boostEnergy = Math.max(0, this.boostEnergy - 16);

        if (hasMoveInput) {
          this.facingYaw = Math.atan2(_wishDir.x, _wishDir.z);
        }
        const boostDirX = Math.sin(this.facingYaw);
        const boostDirZ = Math.cos(this.facingYaw);
        const airSpeed = 38;
        this.velocity.x = boostDirX * airSpeed;
        this.velocity.z = boostDirZ * airSpeed;
        this.velocity.y = Math.max(this.velocity.y * 0.15, 2.2);
        this.isBoosting = true;
        soundEngine.playBoost(true);
        onBoostTrigger(true);
      }
    }

    // 6. Ground & Air Momentum Physics (Smooth Acceleration + Slope Hugging + Weight)
    if (this.grounded) {
      if (this.waterSkimming) {
        _groundNorm.set(0, 1, 0);
      } else {
        this.sampleGroundNormal(this.position.x, this.position.z, _groundNorm);
      }
      _horizVel.set(this.velocity.x, 0, this.velocity.z);
      const currSpeed = _horizVel.length();

      const rawMax = this.isSuperForm
        ? this.isBoosting
          ? Math.min(56, this.SUPER_BOOST_SPEED * (1 + (this.boostSpeedMult - 1) * 0.45))
          : 34
        : this.isBoosting
        ? this.BOOST_RUN_SPEED * this.boostSpeedMult
        : this.BASE_RUN_SPEED;

      // Analog joystick tilt scales target run speed naturally when not boosting
      const targetMax = this.isBoosting ? rawMax : rawMax * (0.35 + 0.65 * inputMag);

      if (hasMoveInput) {
        // Progressive acceleration curve: crisp launch, smooth build-up to top speed; crisp drop when boost ends
        const accel = this.isSuperForm
          ? this.isBoosting
            ? 38
            : 24
          : this.isBoosting
          ? 48 * this.boostSpeedMult
          : currSpeed < 10
          ? 28
          : 16;
        const decelDamp = !this.isBoosting && currSpeed > targetMax + 1.5 ? 9.5 : 4.5;
        const nextSpeed =
          currSpeed < targetMax
            ? Math.min(targetMax, currSpeed + accel * safeDt)
            : THREE.MathUtils.damp(currSpeed, targetMax, decelDamp, safeDt);

        if (currSpeed < 1.8) {
          _horizVel.copy(_wishDir).multiplyScalar(Math.min(accel * safeDt + 2.5, targetMax));
        } else {
          const speedRatio = THREE.MathUtils.clamp(currSpeed / this.BOOST_RUN_SPEED, 0, 1);
          // Super Sonic keeps a high responsive turn rate at top speed so turning never feels sluggish or twitchy
          const turnRate = this.isSuperForm
            ? THREE.MathUtils.lerp(13.0, 9.2, speedRatio)
            : THREE.MathUtils.lerp(13.0, 5.2, speedRatio);
          _vA.copy(_horizVel).normalize();
          const dot = _vA.dot(_wishDir);

          // Crisp braking skid on sharp 140°+ reversals
          if (dot < -0.6 && !this.isBoosting) {
            const braked = Math.max(0, currSpeed - 56 * safeDt);
            _horizVel.copy(_vA).multiplyScalar(braked);
            this.bankAngle = THREE.MathUtils.damp(this.bankAngle, 0, 10, safeDt);
            if (currSpeed > 7) this.isSkidding = true;
          } else {
            _vA.lerp(_wishDir, 1 - Math.exp(-turnRate * safeDt)).normalize();
            _horizVel.copy(_vA).multiplyScalar(nextSpeed);

            const crossY = _vA.x * _wishDir.z - _vA.z * _wishDir.x;
            const targetBank = THREE.MathUtils.clamp(crossY * 0.9 * speedRatio, -0.45, 0.45);
            this.bankAngle = THREE.MathUtils.damp(this.bankAngle, targetBank, 10, safeDt);
          }
        }

        // Physical slope influence (gentle downhill gain, uphill resistance)
        const slopeDot = _groundNorm.x * _horizVel.x + _groundNorm.z * _horizVel.z;
        if (slopeDot > 0) {
          _horizVel.addScaledVector(_horizVel.clone().normalize(), Math.min(slopeDot * 0.35, 8) * safeDt);
        } else if (!this.isBoosting && currSpeed > 8) {
          _horizVel.addScaledVector(_horizVel.clone().normalize(), Math.max(slopeDot * 0.25, -6) * safeDt);
        }
      } else {
        // Momentum coasting friction
        const decel = currSpeed > 18 ? 22 : 28;
        const nextSpeed = Math.max(0, currSpeed - decel * safeDt);
        if (currSpeed > 0.01) {
          _horizVel.multiplyScalar(nextSpeed / currSpeed);
        }
        this.bankAngle = THREE.MathUtils.damp(this.bankAngle, 0, 12, safeDt);
      }

      this.velocity.x = _horizVel.x;
      this.velocity.z = _horizVel.z;
    } else {
      // Airborne Physics, Air Boost & Character-Unique Aerial Abilities
      let usingAirAbility = false;
      if (this.airBoostTimer > 0) {
        this.airBoostTimer -= safeDt;
        this.velocity.y = THREE.MathUtils.damp(this.velocity.y, 0.6, 8, safeDt);
        if (this.airBoostTimer <= 0) {
          this.isBoosting = false;
        }
      } else if (input.stompPressed) {
        this.abilityActive = false;
        this.dropDashCharged = false;
        this.velocity.x *= 0.2;
        this.velocity.z *= 0.2;
        this.velocity.y = this.isSuperForm ? -48 : this.characterId === 'knuckles' ? -56 : -48;
      } else if (this.isSuperForm && input.jumpHeld) {
        this.velocity.y = THREE.MathUtils.damp(this.velocity.y, 14.5, 7.5, safeDt);
      } else if (this.isSuperForm) {
        this.velocity.y = THREE.MathUtils.damp(this.velocity.y, -1.2, 5.5, safeDt);
      } else if (!this.inWater && !this.abilityFatigued) {
        if (
          this.characterId === 'tails' &&
          input.jumpHeld &&
          this.coyoteTimer <= 0 &&
          this.velocity.y < 14 &&
          this.abilityStamina > 0
        ) {
          // Tails: Propeller Flight with Stamina & Fatigue
          usingAirAbility = true;
          this.abilityActive = true;
          const drain = 28 * safeDt;
          this.abilityStamina = Math.max(0, this.abilityStamina - drain);
          this.velocity.y = THREE.MathUtils.damp(this.velocity.y, 8.8, 9, safeDt);
          if (this.abilityStamina <= 0.1) {
            this.abilityFatigued = true;
            this.abilityActive = false;
          }
        } else if (
          this.characterId === 'knuckles' &&
          input.jumpHeld &&
          this.coyoteTimer <= 0 &&
          this.velocity.y < 3.5 &&
          this.abilityStamina > 0
        ) {
          // Knuckles: High-speed Horizontal Glide
          usingAirAbility = true;
          this.abilityActive = true;
          this.abilityStamina = Math.max(0, this.abilityStamina - 10 * safeDt);
          this.velocity.y = Math.max(this.velocity.y - 8 * safeDt, -2.35);
          const glideDirX = hasMoveInput ? _wishDir.x : Math.sin(this.facingYaw);
          const glideDirZ = hasMoveInput ? _wishDir.z : Math.cos(this.facingYaw);
          const glideSpeed = this.isBoosting ? 42 : 30;
          this.velocity.x = THREE.MathUtils.damp(this.velocity.x, glideDirX * glideSpeed, 7, safeDt);
          this.velocity.z = THREE.MathUtils.damp(this.velocity.z, glideDirZ * glideSpeed, 7, safeDt);
          if (this.abilityStamina <= 0.1) {
            this.abilityFatigued = true;
            this.abilityActive = false;
          }
        } else if (
          (this.characterId === 'sage' || this.characterId === 'silver' || this.characterId === 'shadow') &&
          input.jumpHeld &&
          this.coyoteTimer <= 0 &&
          this.velocity.y < 4.5 &&
          this.abilityStamina > 0
        ) {
          // Sage / Silver Telekinetic Levitation & Shadow Air-Shoe Hover
          usingAirAbility = true;
          this.abilityActive = true;
          const drainRate = this.characterId === 'shadow' ? 23 : 19;
          const targetVy = this.characterId === 'silver' ? 4.2 : this.characterId === 'sage' ? 3.2 : 0.8;
          this.abilityStamina = Math.max(0, this.abilityStamina - drainRate * safeDt);
          this.velocity.y = THREE.MathUtils.damp(this.velocity.y, targetVy, 10, safeDt);
          if (this.abilityStamina <= 0.1) {
            this.abilityFatigued = true;
            this.abilityActive = false;
          }
        } else if (
          this.characterId === 'blaze' &&
          input.jumpPressed &&
          this.coyoteTimer <= 0 &&
          this.blazeDoubleJumpAvailable &&
          this.abilityStamina >= 22
        ) {
          // Blaze: Axle Tornado Flame Double-Jump
          this.blazeDoubleJumpAvailable = false;
          this.abilityStamina = Math.max(0, this.abilityStamina - 24);
          this.abilityBurstTimer = 0.45;
          this.velocity.y = 20.5;
          soundEngine.playJump(true);
          if (this.abilityStamina <= 0.1) {
            this.abilityFatigued = true;
          }
        } else if (
          this.characterId === 'sonic' &&
          input.jumpHeld &&
          this.coyoteTimer <= 0 &&
          this.velocity.y < 1.5 &&
          this.abilityStamina > 0
        ) {
          // Sonic: Mid-Air Drop-Dash Charge (launches forward upon landing!)
          usingAirAbility = true;
          this.abilityActive = true;
          this.dropDashCharged = true;
          this.abilityStamina = Math.max(0, this.abilityStamina - 10 * safeDt);
          this.velocity.y -= this.GRAVITY * safeDt;
        } else {
          this.velocity.y -= this.GRAVITY * safeDt;
        }
      } else {
        this.velocity.y -= this.GRAVITY * safeDt;
      }

      if (!usingAirAbility) {
        this.abilityActive = false;
        if (!input.jumpHeld) this.dropDashCharged = false;
        if (!this.inWater && this.abilityStamina < this.abilityMaxStamina) {
          this.abilityStamina = Math.min(this.abilityMaxStamina, this.abilityStamina + 8 * safeDt);
          if (this.abilityFatigued && this.abilityStamina >= 25) {
            this.abilityFatigued = false;
          }
        }
      }

      if (hasMoveInput && this.airBoostTimer <= 0) {
        _horizVel.set(this.velocity.x, 0, this.velocity.z);
        const airSpd = _horizVel.length();
        const airMax = this.isSuperForm
          ? this.isBoosting
            ? this.SUPER_BOOST_SPEED
            : 34
          : usingAirAbility && this.characterId === 'tails'
          ? 24
          : Math.max(airSpd, 24);
        if (this.isSuperForm) {
          // Smooth, locked-in directional air steering for Super Sonic (no wild sideways overshoot!)
          const targetSpd = this.isBoosting ? airMax : airMax * (0.4 + 0.6 * inputMag);
          const nextSpd = THREE.MathUtils.damp(airSpd, targetSpd, this.isBoosting ? 5.5 : 4.8, safeDt);
          if (airSpd > 1.2) {
            _vA.copy(_horizVel).normalize();
            _vA.lerp(_wishDir, 1 - Math.exp(-8.5 * safeDt)).normalize();
            _horizVel.copy(_vA).multiplyScalar(nextSpd);
          } else {
            _horizVel.copy(_wishDir).multiplyScalar(Math.min(targetSpd, 28 * safeDt + 2.5));
          }
        } else {
          const airAccel = usingAirAbility ? 34 : 28;
          _horizVel.addScaledVector(_wishDir, airAccel * safeDt);
          if (_horizVel.length() > airMax) {
            _horizVel.setLength(airMax);
          }
        }
        this.velocity.x = _horizVel.x;
        this.velocity.z = _horizVel.z;
      } else if (this.isSuperForm && !hasMoveInput && this.airBoostTimer <= 0 && this.springTimer <= 0) {
        // Gentle air-brake when player releases directional keys in Super Form so hovering stays precise
        this.velocity.x = THREE.MathUtils.damp(this.velocity.x, 0, 4.2, safeDt);
        this.velocity.z = THREE.MathUtils.damp(this.velocity.z, 0, 4.2, safeDt);
      }
      this.bankAngle = THREE.MathUtils.damp(this.bankAngle, 0, 8, safeDt);
    }

    // 5.5 Deep Ocean Water Physics: High-Speed Hydroplane Run vs. Slow Walk & Sink
    const preFloorY = this.sampleGroundHeight(this.position.x, this.position.z, this.position.y, this.position.y);
    const WATER_SURFACE_Y = -0.35;
    const WATER_SKIM_Y = WATER_SURFACE_Y + 0.08;
    const overDeepWater = !this.isCyberSpace && preFloorY < -0.58;

    if (overDeepWater && !this.isSuperForm) {
      const horizSpd = Math.hypot(this.velocity.x, this.velocity.z);
      const canEnterSkim =
        this.velocity.y > -22 &&
        (this.isBoosting || this.airBoostTimer > 0 || horizSpd >= 21.0);
      const canKeepSkim = this.waterSkimming && (this.isBoosting || horizSpd >= 18.5);
      const atWaterTop = this.position.y >= WATER_SURFACE_Y - 0.6 && this.position.y <= WATER_SURFACE_Y + 0.35;

      if (!this.inWater && atWaterTop && (canEnterSkim || canKeepSkim)) {
        // Sonic runs across the water surface at high speed without sinking!
        this.waterSkimming = true;
        this.inWater = false;
        this.grounded = true;
        this.coyoteTimer = 0.14;
        this.canAirBoost = true;
        this.position.y = WATER_SKIM_Y;
        if (this.velocity.y < 0) this.velocity.y = 0;

        // Extra hydroplane resistance if coasting without Boost so slowing down makes Sonic sink
        if (!this.isBoosting && !hasMoveInput) {
          const dampedSpd = Math.max(0, horizSpd - 9.5 * safeDt);
          if (horizSpd > 0.01) {
            this.velocity.x *= dampedSpd / horizSpd;
            this.velocity.z *= dampedSpd / horizSpd;
          }
        }
      } else if (this.position.y <= WATER_SURFACE_Y + 0.08) {
        this.waterSkimming = false;
        this.inWater = true;
        this.isBoosting = false;
        this.airBoostTimer = 0;
        this.grounded = false;
        this.coyoteTimer = 0;

        const swimMax = 8.8;
        _horizVel.set(this.velocity.x, 0, this.velocity.z);
        if (hasMoveInput) {
          _horizVel.addScaledVector(_wishDir, 24 * safeDt);
        } else {
          _horizVel.multiplyScalar(Math.exp(-5.5 * safeDt));
        }
        if (_horizVel.length() > swimMax) {
          _horizVel.setLength(swimMax);
        }
        this.velocity.x = _horizVel.x;
        this.velocity.z = _horizVel.z;

        if (input.jumpPressed) {
          this.velocity.y = 8.4;
        } else {
          this.velocity.y -= 9.2 * safeDt;
          const targetSubmergeY = Math.max(preFloorY + 0.05, WATER_SURFACE_Y - 1.35);
          if (this.position.y < targetSubmergeY) {
            this.velocity.y = THREE.MathUtils.damp(this.velocity.y, 1.4, 4, safeDt);
          }
        }
      } else {
        this.waterSkimming = false;
        this.inWater = false;
      }
    } else {
      this.waterSkimming = false;
      this.inWater = false;
    }

    // 7. Jump (with Coyote Time & Jump Buffer; works off water surface while hydroplaning!)
    let jumpedThisFrame = false;
    if (!this.inWater && this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.jumpBufferTimer = 0;
      this.coyoteTimer = 0;
      this.grounded = false;
      if (this.waterSkimming) {
        this.waterSkimming = false;
        this.position.y = Math.max(this.position.y, WATER_SKIM_Y + 0.08);
      }
      this.velocity.y = this.JUMP_IMPULSE;
      jumpedThisFrame = true;
      soundEngine.playJump(false);
    }

    // Variable jump height when releasing jump early (never cut spring launches, Super Form, or water)
    if (
      !this.inWater &&
      !this.grounded &&
      !input.jumpHeld &&
      this.velocity.y > 6 &&
      this.airBoostTimer <= 0 &&
      this.springTimer <= 0 &&
      !this.isSuperForm
    ) {
      this.velocity.y -= this.GRAVITY * 1.45 * safeDt;
    }

    // 8. Sub-Stepped Position Integration & Anti-Tunneling Ground/Ramp/Collider Clamping
    const wasGrounded = this.grounded && !jumpedThisFrame;
    const prevY = this.position.y;
    const disp = this.velocity.length() * safeDt;
    const subSteps = Math.min(10, Math.max(1, Math.ceil(disp / 0.35)));
    const subDt = safeDt / subSteps;

    let attachedWall = false;
    for (let stepIdx = 0; stepIdx < subSteps; stepIdx++) {
      const stepPrevY = this.position.y;
      this.position.addScaledVector(this.velocity, subDt);

      if (this.is2DMode) {
        this.position.x = THREE.MathUtils.damp(this.position.x, this.laneX, 22, subDt);
        this.velocity.x = 0;
      }

      if (this.isSuperForm && this.position.y > 240) {
        this.position.y = 240;
        this.velocity.y = Math.min(0, this.velocity.y);
      }

      if (!jumpedThisFrame && this.wallDetachCooldown <= 0 && !this.inWater) {
        if (this.tryAttachVerticalSurface(verticalSurfaces, hasMoveInput)) {
          attachedWall = true;
          break;
        }
      }

      const solidTopY = this.resolveSolidColliders(solidColliders);
      const rampFloorY = this.resolveCurvedRampSurfaces(verticalSurfaces, stepPrevY);

      let floorY = this.sampleGroundHeight(this.position.x, this.position.z, this.position.y, stepPrevY);
      const rooftopY = this.getVerticalSurfaceRooftopHeight(this.position.x, this.position.z, verticalSurfaces);
      if (rooftopY !== null && Math.max(this.position.y, stepPrevY) >= rooftopY - 2.2) {
        floorY = Math.max(floorY, rooftopY);
      }
      if (solidTopY !== null && Math.max(this.position.y, stepPrevY) >= solidTopY - 1.5) {
        floorY = Math.max(floorY, solidTopY);
      }
      if (rampFloorY !== null) {
        floorY = Math.max(floorY, rampFloorY);
      }

      if (!this.isCyberSpace && floorY < -0.58) {
        if (this.isSuperForm && this.position.y <= 0.35) {
          this.position.y = 0.35;
          if (this.velocity.y < 0) this.velocity.y = 0;
          this.grounded = true;
        } else if (this.waterSkimming && !jumpedThisFrame && this.position.y <= WATER_SURFACE_Y + 0.28) {
          this.position.y = WATER_SKIM_Y;
          if (this.velocity.y < 0) this.velocity.y = 0;
          this.grounded = true;
        } else {
          // Deep ocean: clamp only against actual seabed & world island boundary
          if (this.position.y < floorY + 0.05) {
            this.position.y = floorY + 0.05;
            if (this.velocity.y < 0) this.velocity.y = 0;
          }
          const r = Math.hypot(this.position.x, this.position.z);
          if (r > 1220) {
            this.velocity.x -= (this.position.x / r) * 32 * subDt;
            this.velocity.z -= (this.position.z / r) * 32 * subDt;
          }
        }
      } else if (
        !jumpedThisFrame &&
        this.springTimer <= 0 &&
        wasGrounded &&
        floorY > -35 &&
        this.position.y - floorY <= 1.65 &&
        this.position.y >= floorY - 2.4
      ) {
        this.position.y = floorY;
        this.velocity.y = 0;
        this.grounded = true;
      } else if (
        !jumpedThisFrame &&
        this.springTimer <= 0 &&
        floorY > -35 &&
        ((this.position.y <= floorY + 0.16 && this.velocity.y <= 3.5) ||
          (this.position.y < floorY && stepPrevY >= floorY - 1.8))
      ) {
        if (!wasGrounded && this.velocity.y < -8) {
          this.justLandedImpact = Math.min(1, Math.abs(this.velocity.y) / 36);
        }
        this.position.y = floorY;
        if (this.velocity.y < 0) this.velocity.y = 0;
        this.grounded = true;
      } else {
        this.grounded = false;
      }
    }

    if (attachedWall) {
      return;
    }

    // Sonic Drop-Dash release on landing
    if (!wasGrounded && this.grounded && this.dropDashCharged && this.characterId === 'sonic') {
      this.dropDashCharged = false;
      this.abilityBurstTimer = 0.35;
      const fwdX = Math.sin(this.facingYaw);
      const fwdZ = Math.cos(this.facingYaw);
      this.velocity.x = fwdX * 45;
      this.velocity.z = fwdZ * 45;
      this.isBoosting = true;
      soundEngine.playBoost(false);
    } else if (this.grounded) {
      this.dropDashCharged = false;
    }

    // Final safety clamp against terrain penetration on sharp concave bends (never cancel jump/spring)
    if (!jumpedThisFrame && this.springTimer <= 0 && !this.inWater && (this.grounded || !this.isCyberSpace)) {
      const finalFloorY = this.sampleGroundHeight(this.position.x, this.position.z, this.position.y, prevY);
      if (finalFloorY > -0.58 && this.position.y < finalFloorY) {
        this.position.y = finalFloorY;
        if (this.velocity.y < 0) this.velocity.y = 0;
        this.grounded = true;
      }
    }

    // 10. Facing, Speed, State, Orientation
    _horizVel.set(this.velocity.x, 0, this.velocity.z);
    this.speed = _horizVel.length();
    if (this.speed > 1.0) {
      const targetYaw = Math.atan2(_horizVel.x, _horizVel.z);
      const diff = Math.atan2(Math.sin(targetYaw - this.facingYaw), Math.cos(targetYaw - this.facingYaw));
      this.facingYaw += diff * (1 - Math.exp(-15 * safeDt));
    }

    if (this.isSuperForm && this.speed > 28) {
      this.movementState = 'super';
    } else if (this.airBoostTimer > 0) {
      this.movementState = 'air_boost';
    } else if (!this.grounded) {
      this.movementState = 'air';
    } else if (this.isBoosting) {
      this.movementState = 'boost';
    } else if (this.speed > 1.4) {
      this.movementState = 'run';
    } else {
      this.movementState = 'idle';
    }

    if (this.grounded) {
      if (this.waterSkimming) {
        _groundNorm.set(0, 1, 0);
      } else {
        this.sampleGroundNormal(this.position.x, this.position.z, _groundNorm);
      }
      this.alignOrientation(_groundNorm, safeDt);
    } else {
      this.alignOrientation(_up, safeDt);
    }

    // 11. Cyloop Trail
    this.updateCyloop(input.cyloopHeld && this.grounded && this.speed > 2.5, onCyloop);
  }

  private alignOrientation(normal: THREE.Vector3, dt: number): void {
    const forward = _vA.set(Math.sin(this.facingYaw), 0, Math.cos(this.facingYaw));
    forward.addScaledVector(normal, -forward.dot(normal));
    if (forward.lengthSq() < 0.0001) forward.set(0, 0, 1);
    forward.normalize();

    const right = _vB.crossVectors(normal, forward).normalize();
    const orthoForward = _vC.crossVectors(right, normal).normalize();

    _lookMat.makeBasis(right, normal, orthoForward);
    _targetQuat.setFromRotationMatrix(_lookMat);
    if (Math.abs(this.bankAngle) > 0.001) {
      const bankQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -this.bankAngle);
      _targetQuat.multiply(bankQ);
    }
    this.orientation.slerp(_targetQuat, 1 - Math.exp(-16 * dt));
  }

  private alignOrientationToFrame(forward: THREE.Vector3, normal: THREE.Vector3, dt: number): void {
    const f = _vD.copy(forward).normalize();
    const n = _vE.copy(normal).normalize();
    const right = _vB.crossVectors(n, f);
    if (right.lengthSq() < 0.0001) {
      this.alignOrientation(n, dt);
      return;
    }
    right.normalize();
    const orthoForward = _vC.crossVectors(right, n).normalize();
    _lookMat.makeBasis(right, n, orthoForward);
    _targetQuat.setFromRotationMatrix(_lookMat);
    if (Math.abs(this.bankAngle) > 0.001) {
      _loopBankQuat.setFromAxisAngle(_fwdZAxis, -this.bankAngle * 0.45);
      _targetQuat.multiply(_loopBankQuat);
    }
    this.orientation.slerp(_targetQuat, 1 - Math.exp(-18 * dt));
  }

  // ---- SOLID WORLD COLLIDER RESOLUTION (2-Pass Anti-Tunneling) ----
  private resolveSolidColliders(colliders: SolidCollider[]): number | null {
    const playerRadius = 0.48;
    const playerHeight = 1.65;
    let bestTop: number | null = null;

    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < colliders.length; i++) {
        const c = colliders[i];

        // Broad-phase fast-skip: ignore colliders far from player horizontally or vertically
        const boundR =
          c.kind === 'cylinder'
            ? (c.radius ?? 0) + 1.5
            : Math.max(c.halfX ?? 0, c.halfZ ?? 0) * 1.45 + 1.5;
        const dxRaw = this.position.x - c.x;
        if (dxRaw > boundR || dxRaw < -boundR) continue;
        const dzRaw = this.position.z - c.z;
        if (dzRaw > boundR || dzRaw < -boundR) continue;
        if (this.position.y > c.maxY + 1.8 && !c.walkableTop) continue;
        if (this.position.y + playerHeight < c.minY - 0.5) continue;

        if (c.kind === 'cylinder' && c.radius !== undefined) {
          const dx = dxRaw;
          const dz = dzRaw;
          const distSq = dx * dx + dz * dz;
          const minDist = c.radius + playerRadius;

          const steppingOntoTop = c.walkableTop && this.position.y >= c.maxY - 1.1;
          if (steppingOntoTop && distSq <= c.radius * c.radius + 0.55) {
            bestTop = bestTop === null ? c.maxY : Math.max(bestTop, c.maxY);
          }

          if (!steppingOntoTop && this.position.y + 0.3 < c.maxY && this.position.y + playerHeight > c.minY) {
            if (distSq < minDist * minDist && distSq > 0.00001) {
              const dist = Math.sqrt(distSq);
              const nx = dx / dist;
              const nz = dz / dist;
              const push = minDist - dist;
              this.position.x += nx * push;
              this.position.z += nz * push;
              const vn = this.velocity.x * nx + this.velocity.z * nz;
              if (vn < 0) {
                this.velocity.x -= nx * vn;
                this.velocity.z -= nz * vn;
              }
            }
          }
        } else if (c.kind === 'box' && c.halfX !== undefined && c.halfZ !== undefined) {
          // Correct Three.js Y-rotation inverse transform: world->local uses +rot with (dx*cos - dz*sin, dx*sin + dz*cos)
          const rot = c.rotY || 0;
          const cos = rot === 0 ? 1 : Math.cos(rot);
          const sin = rot === 0 ? 0 : Math.sin(rot);
          const dx = dxRaw;
          const dz = dzRaw;
          const lx = dx * cos - dz * sin;
          const lz = dx * sin + dz * cos;

          if (
            c.walkableTop &&
            Math.abs(lx) <= c.halfX + 0.28 &&
            Math.abs(lz) <= c.halfZ + 0.28 &&
            this.position.y >= c.maxY - 0.75
          ) {
            bestTop = bestTop === null ? c.maxY : Math.max(bestTop, c.maxY);
          }

          if (this.position.y + 0.3 < c.maxY && this.position.y + playerHeight > c.minY) {
            const clx = THREE.MathUtils.clamp(lx, -c.halfX, c.halfX);
            const clz = THREE.MathUtils.clamp(lz, -c.halfZ, c.halfZ);
            const ox = lx - clx;
            const oz = lz - clz;
            const distSq = ox * ox + oz * oz;

            if (distSq < playerRadius * playerRadius) {
              let lnx = 0;
              let lnz = 0;
              let push = 0;
              if (distSq > 0.00001) {
                const dist = Math.sqrt(distSq);
                lnx = ox / dist;
                lnz = oz / dist;
                push = playerRadius - dist;
              } else {
                // Inside box: push out along shallowest axis
                const px = c.halfX - Math.abs(lx);
                const pz = c.halfZ - Math.abs(lz);
                if (px < pz) {
                  lnx = lx >= 0 ? 1 : -1;
                  push = px + playerRadius;
                } else {
                  lnz = lz >= 0 ? 1 : -1;
                  push = pz + playerRadius;
                }
              }

              // Local -> World vector rotation under Three.js rotation.y = rot
              const wx = lnx * cos + lnz * sin;
              const wz = -lnx * sin + lnz * cos;
              this.position.x += wx * push;
              this.position.z += wz * push;
              const vn = this.velocity.x * wx + this.velocity.z * wz;
              if (vn < 0) {
                this.velocity.x -= wx * vn;
                this.velocity.z -= wz * vn;
              }
            }
          }
        }
      }
    }

    return bestTop;
  }

  // ---- CURVED RAMP WALKABLE & ANTI-CLIPPING CURVE RESOLUTION ----
  private resolveCurvedRampSurfaces(surfaces: VerticalSurface[], prevY: number): number | null {
    let bestRampY: number | null = null;
    const playerRadius = 0.45;

    for (let i = 0; i < surfaces.length; i++) {
      const s = surfaces[i];
      if (s.kind !== 'curved_ramp' || !s.rampDir || !s.rampRadius || !s.rampWidth) continue;

      const R = s.rampRadius;
      const halfW = s.rampWidth * 0.5;
      const dx = this.position.x - s.position.x;
      const dz = this.position.z - s.position.z;
      const fwd = dx * s.rampDir.x + dz * s.rampDir.z;
      const lat = dx * -s.rampDir.z + dz * s.rampDir.x;

      if (Math.abs(lat) <= halfW + playerRadius && fwd >= -0.45 && fwd <= R + 1.85) {
        const clampedFwd = THREE.MathUtils.clamp(fwd, 0, R);
        const angle = Math.asin(THREE.MathUtils.clamp(clampedFwd / R, 0, 1));
        const surfaceY = fwd <= R ? s.position.y + R - Math.cos(angle) * R : s.position.y + R;
        const enteredFromBack =
          fwd > R * 0.65 &&
          prevY < s.position.y + R * 0.55 &&
          this.velocity.x * s.rampDir.x + this.velocity.z * s.rampDir.z < -0.5;

        if (!enteredFromBack && (Math.max(this.position.y, prevY) >= surfaceY - 2.6 || fwd <= R * 0.72)) {
          // Sonic is on the curved front face: ride strictly on top of the curve & deflect velocity upward
          bestRampY = bestRampY === null ? surfaceY : Math.max(bestRampY, surfaceY);
          if (this.position.y < surfaceY && this.position.y >= s.position.y - 0.8) {
            this.position.y = surfaceY;
            const nx = -s.rampDir.x * Math.sin(angle);
            const ny = Math.cos(angle);
            const nz = -s.rampDir.z * Math.sin(angle);
            const vn = this.velocity.x * nx + this.velocity.y * ny + this.velocity.z * nz;
            if (vn < 0) {
              this.velocity.x -= nx * vn;
              this.velocity.y -= ny * vn;
              this.velocity.z -= nz * vn;
            }
          }

          // Slow walk up steep upper section slides gently back toward base rather than clipping through
          if (fwd <= R && angle > 0.78 && !this.isBoosting && Math.hypot(this.velocity.x, this.velocity.z) < 12) {
            this.velocity.x -= s.rampDir.x * 26 * 0.016;
            this.velocity.z -= s.rampDir.z * 26 * 0.016;
          }
        } else if (this.position.y + 1.55 > s.position.y && this.position.y < s.position.y + R) {
          // Genuinely colliding with the solid back or side wall from outside
          const backPush = R + 1.85 + playerRadius - fwd;
          const sidePush = halfW + playerRadius - Math.abs(lat);
          if (enteredFromBack && backPush < sidePush) {
            this.position.x += s.rampDir.x * backPush;
            this.position.z += s.rampDir.z * backPush;
            const vn = this.velocity.x * s.rampDir.x + this.velocity.z * s.rampDir.z;
            if (vn < 0) {
              this.velocity.x -= s.rampDir.x * vn;
              this.velocity.z -= s.rampDir.z * vn;
            }
          } else {
            const latSign = lat >= 0 ? 1 : -1;
            const latX = -s.rampDir.z * latSign;
            const latZ = s.rampDir.x * latSign;
            this.position.x += latX * sidePush;
            this.position.z += latZ * sidePush;
            const vn = this.velocity.x * latX + this.velocity.z * latZ;
            if (vn < 0) {
              this.velocity.x -= latX * vn;
              this.velocity.z -= latZ * vn;
            }
          }
        }
      }
    }
    return bestRampY;
  }

  // ---- VERTICAL SURFACE RUNNING ----
  private tryAttachVerticalSurface(surfaces: VerticalSurface[], hasMoveInput: boolean): boolean {
    const horizSpeed = Math.hypot(this.velocity.x, this.velocity.z);

    for (const s of surfaces) {
      if (s.kind === 'curved_ramp' && s.rampDir && s.rampRadius && s.rampWidth) {
        // Curved ramps engage seamlessly at run speed (>= 8.5) OR when boosting!
        if (horizSpeed < 8.5 && !this.isBoosting && this.airBoostTimer <= 0) continue;

        const dx = this.position.x - s.position.x;
        const dz = this.position.z - s.position.z;
        const fwd = dx * s.rampDir.x + dz * s.rampDir.z;
        const lat = dx * -s.rampDir.z + dz * s.rampDir.x;
        const R = s.rampRadius;
        const approachDot = (this.velocity.x * s.rampDir.x + this.velocity.z * s.rampDir.z) / (horizSpeed || 1);

        if (
          Math.abs(lat) <= s.rampWidth * 0.5 + 0.55 &&
          fwd >= -0.1 &&
          fwd <= R * 0.98 &&
          (approachDot > 0.2 || this.isBoosting)
        ) {
          const angle = Math.asin(THREE.MathUtils.clamp(fwd / R, 0, 1));
          const rampY = s.position.y + R - Math.cos(angle) * R;
          if (Math.abs(this.position.y - rampY) < 2.8) {
            const nx = -s.rampDir.x * Math.sin(angle);
            const ny = Math.cos(angle);
            const nz = -s.rampDir.z * Math.sin(angle);
            this.wallNormal.set(nx, ny, nz).normalize();
            this.activeWall = s;
            this.wallClimbVel = Math.max(horizSpeed, 26);
            this.wallLatVel = 0;
            this.grounded = false;
            this.canAirBoost = true;
            return true;
          }
        }
        continue;
      }

      if (horizSpeed < this.WALL_ATTACH_MIN_SPEED && !this.isBoosting && this.airBoostTimer <= 0) {
        continue;
      }

      if (s.kind === 'cylinder_tower' && s.radius && s.height) {
        const dx = this.position.x - s.position.x;
        const dz = this.position.z - s.position.z;
        const dist = Math.hypot(dx, dz);
        const relY = this.position.y - s.position.y;
        if (relY >= 0 && relY < s.height - 1.5 && Math.abs(dist - s.radius) < 1.25) {
          const nx = dx / (dist || 1);
          const nz = dz / (dist || 1);
          const approachDot = (this.velocity.x * -nx + this.velocity.z * -nz) / (horizSpeed || 1);
          if ((approachDot > 0.45 && hasMoveInput) || this.isBoosting) {
            this.wallNormal.set(nx, 0, nz).normalize();
            this.activeWall = s;
            this.wallClimbVel = Math.max(horizSpeed * 0.9, 22);
            this.wallLatVel = 0;
            this.position.x = s.position.x + nx * (s.radius + 0.55);
            this.position.z = s.position.z + nz * (s.radius + 0.55);
            this.grounded = false;
            this.canAirBoost = true;
            return true;
          }
        }
      } else if (s.kind === 'box_wall' && s.halfSize) {
        const rot = s.rotationY || 0;
        const cos = Math.cos(rot);
        const sin = Math.sin(rot);
        const dx = this.position.x - s.position.x;
        const dz = this.position.z - s.position.z;
        const lx = dx * cos - dz * sin;
        const lz = dx * sin + dz * cos;
        const relY = this.position.y - s.position.y;

        if (relY >= 0 && relY < s.halfSize.y - 1.2) {
          const margin = 1.15;
          const onFrontBack = Math.abs(lx) <= s.halfSize.x && Math.abs(Math.abs(lz) - s.halfSize.z) < margin;
          const onLeftRight = Math.abs(lz) <= s.halfSize.z && Math.abs(Math.abs(lx) - s.halfSize.x) < margin;
          if (onFrontBack || onLeftRight) {
            let lnx = 0;
            let lnz = 0;
            let snappedLx = lx;
            let snappedLz = lz;
            if (onFrontBack) {
              lnz = lz >= 0 ? 1 : -1;
              snappedLz = lnz * (s.halfSize.z + 0.54);
            } else {
              lnx = lx >= 0 ? 1 : -1;
              snappedLx = lnx * (s.halfSize.x + 0.54);
            }

            this.wallNormal.set(lnx * cos + lnz * sin, 0, -lnx * sin + lnz * cos).normalize();
            const approachDot = (this.velocity.x * -this.wallNormal.x + this.velocity.z * -this.wallNormal.z) / (horizSpeed || 1);
            if ((approachDot > 0.45 && hasMoveInput) || this.isBoosting) {
              this.position.x = s.position.x + snappedLx * cos + snappedLz * sin;
              this.position.z = s.position.z - snappedLx * sin + snappedLz * cos;
              this.activeWall = s;
              this.wallClimbVel = Math.max(horizSpeed * 0.92, 22);
              this.wallLatVel = 0;
              this.grounded = false;
              this.canAirBoost = true;
              return true;
            }
          }
        }
      }
    }
    return false;
  }

  private updateWallRun(
    dt: number,
    input: InputState,
    moveX: number,
    moveZ: number,
    onBoostTrigger: (isAir: boolean) => void
  ): void {
    const s = this.activeWall!;
    this.movementState = 'wall_run';

    if (input.boostHeld && this.boostEnergy > 2) {
      if (!this.isBoosting) {
        soundEngine.playBoost(false);
        onBoostTrigger(false);
      }
      this.isBoosting = true;
      this.boostEnergy = Math.max(0, this.boostEnergy - 9 * dt);
    } else {
      this.isBoosting = false;
    }

    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = 0;
      this.activeWall = null;
      this.wallDetachCooldown = 0.28;
      this.canAirBoost = true;
      this.velocity.copy(this.wallNormal).multiplyScalar(18);
      this.velocity.y = 18;
      this.facingYaw = Math.atan2(this.velocity.x, this.velocity.z);
      soundEngine.playJump(true);
      return;
    }

    if (s.kind === 'curved_ramp' && s.rampDir && s.rampRadius) {
      const targetClimb = this.isBoosting ? 44 : 30;
      this.wallClimbVel = THREE.MathUtils.damp(this.wallClimbVel, targetClimb, 5.5, dt);
      const R = s.rampRadius;
      const dx = this.position.x - s.position.x;
      const dz = this.position.z - s.position.z;
      const fwd = dx * s.rampDir.x + dz * s.rampDir.z;
      const curAngle = Math.asin(THREE.MathUtils.clamp(fwd / R, 0, 1));
      const arcAngle = THREE.MathUtils.clamp(curAngle + (this.wallClimbVel * dt) / R, 0, Math.PI / 2);

      if (arcAngle >= Math.PI / 2 - 0.03) {
        this.activeWall = null;
        this.wallDetachCooldown = 0.45;
        this.canAirBoost = true;
        this.position.set(
          s.position.x + s.rampDir.x * (R + 1.0),
          s.position.y + R + 1.2,
          s.position.z + s.rampDir.z * (R + 1.0)
        );
        const launchFwd = Math.max(16, this.wallClimbVel * 0.52);
        const launchUp = Math.max(20, this.wallClimbVel * 0.86);
        this.velocity.set(s.rampDir.x * launchFwd, launchUp, s.rampDir.z * launchFwd);
        this.facingYaw = Math.atan2(s.rampDir.x, s.rampDir.z);
        soundEngine.playSpring();
        return;
      }

      const newFwd = Math.sin(arcAngle) * R;
      const newY = s.position.y + R - Math.cos(arcAngle) * R;
      const latAxisX = -s.rampDir.z;
      const latAxisZ = s.rampDir.x;
      const latSteer = _wishDir.x * latAxisX + _wishDir.z * latAxisZ;
      const lat = dx * latAxisX + dz * latAxisZ + latSteer * 10 * dt;
      const clampedLat = THREE.MathUtils.clamp(lat, -(s.rampWidth || 8) * 0.45, (s.rampWidth || 8) * 0.45);
      this.position.set(
        s.position.x + s.rampDir.x * newFwd + latAxisX * clampedLat,
        newY,
        s.position.z + s.rampDir.z * newFwd + latAxisZ * clampedLat
      );
      this.wallNormal.set(-s.rampDir.x * Math.sin(arcAngle), Math.cos(arcAngle), -s.rampDir.z * Math.sin(arcAngle)).normalize();
      this.speed = this.wallClimbVel;
      this.facingYaw = Math.atan2(s.rampDir.x, s.rampDir.z);
      this.velocity.set(
        s.rampDir.x * this.wallClimbVel * Math.cos(arcAngle),
        this.wallClimbVel * Math.sin(arcAngle),
        s.rampDir.z * this.wallClimbVel * Math.cos(arcAngle)
      );
      this.alignWallCharacterOrientation(dt, s.rampDir);
      return;
    }

    if (s.kind === 'cylinder_tower' && s.radius) {
      const dx = this.position.x - s.position.x;
      const dz = this.position.z - s.position.z;
      const dist = Math.hypot(dx, dz) || 1;
      this.wallNormal.set(dx / dist, 0, dz / dist);
    }

    _wallRight.crossVectors(_up, this.wallNormal).normalize();
    _wallUp.crossVectors(this.wallNormal, _wallRight).normalize();

    const maxWallSpd = this.isBoosting ? 38 : 24;
    if (moveZ > 0.1 || this.isBoosting) {
      this.wallClimbVel = THREE.MathUtils.damp(this.wallClimbVel, maxWallSpd, 4.5, dt);
    } else if (moveZ < -0.1) {
      this.wallClimbVel = THREE.MathUtils.damp(this.wallClimbVel, -14, 6, dt);
    } else {
      this.wallClimbVel -= 18 * dt;
    }

    this.wallLatVel = THREE.MathUtils.damp(this.wallLatVel, moveX * 16, 8, dt);

    this.position.y += this.wallClimbVel * dt;
    this.position.addScaledVector(_wallRight, this.wallLatVel * dt);

    if (s.kind === 'cylinder_tower' && s.radius) {
      const dx = this.position.x - s.position.x;
      const dz = this.position.z - s.position.z;
      const dist = Math.hypot(dx, dz) || 1;
      this.wallNormal.set(dx / dist, 0, dz / dist);
      this.position.x = s.position.x + this.wallNormal.x * (s.radius + 0.55);
      this.position.z = s.position.z + this.wallNormal.z * (s.radius + 0.55);
    } else if (s.kind === 'box_wall' && s.halfSize) {
      const rot = s.rotationY || 0;
      const cos = Math.cos(rot);
      const sin = Math.sin(rot);
      const dx = this.position.x - s.position.x;
      const dz = this.position.z - s.position.z;
      let lx = dx * cos - dz * sin;
      let lz = dx * sin + dz * cos;
      if (Math.abs(lx) > s.halfSize.x + 1.2 && Math.abs(lz) > s.halfSize.z + 1.2) {
        this.activeWall = null;
        this.wallDetachCooldown = 0.22;
        return;
      }
      // Keep player strictly outside the wall face so they never clip inside skyscrapers
      const localNx = this.wallNormal.x * cos - this.wallNormal.z * sin;
      const localNz = this.wallNormal.x * sin + this.wallNormal.z * cos;
      if (Math.abs(localNx) > Math.abs(localNz)) {
        lx = Math.sign(localNx || 1) * (s.halfSize.x + 0.54);
      } else {
        lz = Math.sign(localNz || 1) * (s.halfSize.z + 0.54);
      }
      this.position.x = s.position.x + lx * cos + lz * sin;
      this.position.z = s.position.z - lx * sin + lz * cos;
    }

    const wallTop = s.position.y + (s.height || 14);
    if (this.position.y >= wallTop - 0.3) {
      this.activeWall = null;
      this.wallDetachCooldown = 0.25;
      this.position.y = wallTop + 0.3;
      this.position.addScaledVector(this.wallNormal, -2.2);
      this.velocity.copy(this.wallNormal).multiplyScalar(-16);
      this.velocity.y = 9.5;
      this.facingYaw = Math.atan2(this.velocity.x, this.velocity.z);
      soundEngine.playJump(true);
      return;
    }

    const gh = this.sampleGroundHeight(this.position.x, this.position.z, this.position.y);
    if (this.position.y <= gh + 0.1 || this.wallClimbVel < -5) {
      this.activeWall = null;
      this.wallDetachCooldown = 0.25;
      this.velocity.copy(this.wallNormal).multiplyScalar(8);
      this.velocity.y = 3;
      return;
    }

    this.speed = Math.hypot(this.wallClimbVel, this.wallLatVel);
    this.velocity.set(_wallRight.x * this.wallLatVel, this.wallClimbVel, _wallRight.z * this.wallLatVel);
    this.alignWallCharacterOrientation(dt);
  }

  private alignWallCharacterOrientation(dt: number, rampDir?: THREE.Vector3): void {
    const normal = this.wallNormal;
    if (rampDir) {
      _wallRight.set(-rampDir.z, 0, rampDir.x).normalize();
      _wallUp.crossVectors(normal, _wallRight).normalize();
      _lookMat.makeBasis(_wallRight.clone().negate(), normal, _wallUp);
    } else {
      _wallRight.crossVectors(_up, normal);
      if (_wallRight.lengthSq() < 0.001) _wallRight.set(1, 0, 0);
      _wallRight.normalize();
      _wallUp.crossVectors(normal, _wallRight).normalize();
      _lookMat.makeBasis(_wallRight.clone().negate(), normal, _wallUp);
    }
    _targetQuat.setFromRotationMatrix(_lookMat);
    this.orientation.slerp(_targetQuat, 1 - Math.exp(-18 * dt));
  }

  private getVerticalSurfaceRooftopHeight(x: number, z: number, surfaces: VerticalSurface[]): number | null {
    for (const s of surfaces) {
      if (s.kind === 'cylinder_tower' && s.radius && s.height) {
        if (Math.hypot(x - s.position.x, z - s.position.z) <= s.radius + 2.2) {
          return s.position.y + s.height;
        }
      } else if (s.kind === 'box_wall' && s.halfSize && s.height) {
        const rot = s.rotationY || 0;
        const cos = Math.cos(rot);
        const sin = Math.sin(rot);
        const dx = x - s.position.x;
        const dz = z - s.position.z;
        const lx = dx * cos - dz * sin;
        const lz = dx * sin + dz * cos;
        if (Math.abs(lx) <= s.halfSize.x + 0.6 && Math.abs(lz) <= s.halfSize.z + 0.6) {
          return s.position.y + s.height;
        }
      }
    }
    return null;
  }

  // ---- GRIND RAIL TRAVERSAL ----
  private tryAttachGrindRail(rails: GrindRail[], loopOnly = false): boolean {
    for (const rail of rails) {
      const isLoop = Boolean(rail.isLoopTube);
      if (loopOnly && !isLoop) continue;
      const samples = Math.min(200, Math.max(28, Math.ceil(rail.length / (isLoop ? 2.4 : 3.2))));
      const attachDist = isLoop ? (loopOnly ? 5.2 : 4.8) : 2.4;
      let bestT = -1;
      let bestDist = attachDist;
      for (let i = 0; i <= samples; i++) {
        const t = i / samples;
        if (loopOnly && t > 0.12 && t < 0.88) continue;
        const pt = rail.curve.getPointAt(t, _vA);
        const d = pt.distanceTo(this.position);
        if (d < bestDist) {
          bestDist = d;
          bestT = t;
        }
      }
      if (bestT >= 0) {
        this.activeRail = rail;
        this.railT = bestT;
        const tan = rail.curve.getTangentAt(bestT, _vB);
        if (isLoop && bestT < 0.14) {
          this.railDir = 1;
        } else if (isLoop && bestT > 0.86) {
          this.railDir = -1;
        } else {
          const dot = tan.x * this.velocity.x + tan.y * this.velocity.y + tan.z * this.velocity.z;
          this.railDir = dot >= 0 ? 1 : -1;
        }
        const curSpd = Math.hypot(this.velocity.x, this.velocity.z);
        this.railSpeed = isLoop ? Math.max(curSpd, 48) : Math.max(curSpd, 34);
        this.canAirBoost = true;
        this.grounded = false;
        soundEngine.playRing();
        if (isLoop) {
          soundEngine.playBoost(false);
        }
        return true;
      }
    }
    return false;
  }

  private updateRailGrind(dt: number, input: InputState, onBoostTrigger: (isAir: boolean) => void): void {
    const rail = this.activeRail!;
    const isLoop = Boolean(rail.isLoopTube);
    this.movementState = 'rail_grind';

    const boostTarget = isLoop ? 68 : 52;
    const cruiseTarget = isLoop ? 48 : 34;

    if (input.boostHeld && this.boostEnergy > 2) {
      if (!this.isBoosting) {
        soundEngine.playBoost(false);
        onBoostTrigger(false);
      }
      this.isBoosting = true;
      this.boostEnergy = Math.max(0, this.boostEnergy - (isLoop ? 5 : 8) * dt);
      this.railSpeed = THREE.MathUtils.damp(this.railSpeed, boostTarget, 6, dt);
    } else {
      this.isBoosting = false;
      this.railSpeed = THREE.MathUtils.damp(this.railSpeed, cruiseTarget, 4, dt);
    }

    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = 0;
      const tan = rail.curve.getTangentAt(this.railT, _vB).multiplyScalar(this.railDir);
      this.velocity.copy(tan).multiplyScalar(this.railSpeed * 0.72);
      this.velocity.y = this.JUMP_IMPULSE * 0.95;
      this.activeRail = null;
      this.railCooldown = 0.4;
      this.canAirBoost = true;
      soundEngine.playJump(false);
      return;
    }

    this.railT += (this.railDir * this.railSpeed * dt) / rail.length;
    if (this.railT <= 0 || this.railT >= 1) {
      const clampedT = THREE.MathUtils.clamp(this.railT, 0, 1);
      const tan = rail.curve.getTangentAt(clampedT, _vB).multiplyScalar(this.railDir).normalize();
      this.velocity.copy(tan).multiplyScalar(this.railSpeed * (isLoop ? 0.88 : 0.85));
      this.velocity.y = Math.max(this.velocity.y, isLoop ? 9 : 10);
      this.activeRail = null;
      this.railCooldown = isLoop ? 0.55 : 0.35;
      this.canAirBoost = true;
      return;
    }

    const pt = rail.curve.getPointAt(this.railT, _vA);
    const tan = rail.curve.getTangentAt(this.railT, _vB).multiplyScalar(this.railDir).normalize();

    // Compute true rail normal: constant loopNormal gives singularity-free 360-degree upside-down rotation!
    if (isLoop && rail.loopNormal) {
      const sideX = rail.loopNormal.x * this.railDir;
      const sideY = rail.loopNormal.y * this.railDir;
      const sideZ = rail.loopNormal.z * this.railDir;
      _vC.set(sideX, sideY, sideZ);
      _groundNorm.crossVectors(tan, _vC).normalize();
      this.position.copy(pt).addScaledVector(_groundNorm, 0.28);
      this.velocity.copy(tan).multiplyScalar(this.railSpeed);
      this.speed = this.railSpeed;
      if (Math.hypot(tan.x, tan.z) > 0.2) {
        this.facingYaw = Math.atan2(tan.x, tan.z);
      }
      this.alignOrientationToFrame(tan, _groundNorm, dt);
    } else {
      this.position.copy(pt);
      this.position.y += 0.22;
      this.velocity.copy(tan).multiplyScalar(this.railSpeed);
      this.speed = this.railSpeed;
      this.facingYaw = Math.atan2(tan.x, tan.z);

      const railRight = _vC.crossVectors(_up, tan);
      if (railRight.lengthSq() > 0.0001) {
        railRight.normalize();
        _groundNorm.crossVectors(tan, railRight).normalize();
      } else {
        _groundNorm.copy(_up);
      }
      this.alignOrientation(_groundNorm, dt);
    }
  }

  // ---- HOMING TARGET LOCK-ON ----
  private findHomingTarget(enemies: EnemyEntity[]): void {
    let best: HomingTarget | null = null;
    let bestScore = Infinity;
    const fwdX = Math.sin(this.facingYaw);
    const fwdZ = Math.cos(this.facingYaw);

    for (const e of enemies) {
      if (!e.alive) continue;
      const maxRange = e.kind === 'titan' ? 52 : 26;
      const targetY = e.position.y + e.height * 0.55;
      const dx = e.position.x - this.position.x;
      const dy = targetY - this.position.y;
      const dz = e.position.z - this.position.z;
      const dist = Math.hypot(dx, dy, dz);
      if (dist > maxRange || dist < 1.2) continue;

      const dot = (dx * fwdX + dz * fwdZ) / (Math.hypot(dx, dz) || 1);
      if (dot > -0.25 || dist < 12) {
        const normalizedScore = e.kind === 'titan' ? dist * 0.55 : dist;
        if (normalizedScore < bestScore) {
          bestScore = normalizedScore;
          const label =
            e.kind === 'titan'
              ? this.isSuperForm
                ? e.shielded
                  ? 'РАЗБИТЬ ЩИТ!'
                  : 'УДАР СУПЕР-СОНИКА!'
                : 'НУЖЕН СУПЕР СОНИК [T]'
              : e.shielded
              ? 'ЩИТ (Циклоп)'
              : 'АТАКА';
          best = {
            pos: new THREE.Vector3(e.position.x, targetY, e.position.z),
            enemy: e,
            label,
          };
        }
      }
    }
    this.homingTarget = best;
  }

  // ---- CYLOOP SELF-INTERSECTION DETECTOR ----
  private updateCyloop(active: boolean, onCyloop: (ev: CyloopEvent) => void): void {
    this.cyloopActive = active;
    if (!active) {
      if (this.cyloopPoints.length > 0) this.cyloopPoints.length = 0;
      return;
    }

    const pts = this.cyloopPoints;
    const curr = new THREE.Vector3(this.position.x, this.position.y + 0.35, this.position.z);
    if (pts.length === 0 || pts[pts.length - 1].distanceTo(curr) > 1.0) {
      pts.push(curr);
      if (pts.length > 75) pts.shift();

      if (pts.length >= 10) {
        const a = pts[pts.length - 2];
        const b = pts[pts.length - 1];
        for (let i = 0; i < pts.length - 6; i++) {
          const c = pts[i];
          const d = pts[i + 1];
          if (segmentsIntersectXZ(a.x, a.z, b.x, b.z, c.x, c.z, d.x, d.z)) {
            let cx = 0;
            let cz = 0;
            let cy = 0;
            const count = pts.length - i;
            for (let k = i; k < pts.length; k++) {
              cx += pts[k].x;
              cz += pts[k].z;
              cy += pts[k].y;
            }
            cx /= count;
            cz /= count;
            cy /= count;
            let maxR = 4.5;
            for (let k = i; k < pts.length; k++) {
              const r = Math.hypot(pts[k].x - cx, pts[k].z - cz);
              if (r > maxR) maxR = r;
            }
            soundEngine.playCyloopSuccess();
            onCyloop({ center: new THREE.Vector3(cx, cy, cz), radius: maxR + 2.5 });
            pts.length = 0;
            break;
          }
        }
      }
    }
  }
}

function segmentsIntersectXZ(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  cx: number,
  cz: number,
  dx: number,
  dz: number
): boolean {
  const ccw = (p1x: number, p1z: number, p2x: number, p2z: number, p3x: number, p3z: number) =>
    (p3z - p1z) * (p2x - p1x) > (p2z - p1z) * (p3x - p1x);
  return (
    ccw(ax, az, cx, cz, dx, dz) !== ccw(bx, bz, cx, cz, dx, dz) &&
    ccw(ax, az, bx, bz, cx, cz) !== ccw(ax, az, bx, bz, dx, dz)
  );
}
