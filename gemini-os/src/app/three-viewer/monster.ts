import * as THREE from 'three';
import { Updatable } from './updatable';
import { Character } from './character';
import { CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';

export class Monster implements Updatable {
  public speed = 5;
  private raycaster = new THREE.Raycaster();

  public mixer: THREE.AnimationMixer;
  public idleAction: THREE.AnimationAction;
  public walkAction: THREE.AnimationAction;
  public attackAction: THREE.AnimationAction;
  public actionAction: THREE.AnimationAction; // Added for Actor interface
  private dieAction: THREE.AnimationAction;
  public currentAction: THREE.AnimationAction;

  private spawnPoint: THREE.Vector3;
  private wanderRadius = 10;
  public state: 'idle' | 'wandering' | 'attacking' | 'dead' = 'idle';
  private idleTimer = 0;

  public health = 100;
  public maxHealth = 100;
  private healthBar!: CSS2DObject;
  private healthBarProgress!: HTMLDivElement;
  public isDead = false;
  public isDying = false;
  public isTargeted = false;

  public attackCooldown = 2;
  public lastAttackTime = 0;

  // New properties for targeting and actions
  private _targetFunction: (() => THREE.Vector3) | null = null;
  private _actionFunction: ((timeStep: number) => boolean) | null = null; // Returns true if action is done

  public hasTarget(): boolean {
    return !!this._targetFunction;
  }
  public targetDesiredDist: number = 0;
  public targetMaxDist: number = 0;
  public targetReached: boolean = false;

  constructor(public model: THREE.Object3D, private scene: THREE.Object3D, private animations: THREE.AnimationClip[]) {
    this.model.traverse((node) => {
      node.userData['monster'] = this;
    });

    this.spawnPoint = this.model.position.clone(); // Moved initialization here

    this.mixer = new THREE.AnimationMixer(this.model);
    const idleClip = THREE.AnimationClip.findByName(this.animations, 'Idle');
    if (!idleClip) throw new Error("Animation 'Idle' not found!");
    this.idleAction = this.mixer.clipAction(idleClip);

    // Monster doesn't have walk animation so just use idle for now.
    const walkClip = THREE.AnimationClip.findByName(this.animations, 'Idle');
    if (!walkClip) throw new Error("Animation 'Walk' not found!");
    this.walkAction = this.mixer.clipAction(walkClip);

    const attackClip = THREE.AnimationClip.findByName(this.animations, 'Attack');
    if (!attackClip) throw new Error("Animation 'Attack' not found!");
    this.attackAction = this.mixer.clipAction(attackClip);
    this.actionAction = this.attackAction; // Initialize actionAction

    const dieClip = THREE.AnimationClip.findByName(this.animations, 'Die');
    if (!dieClip) throw new Error("Animation 'Die' not found!");
    this.dieAction = this.mixer.clipAction(dieClip);
    this.dieAction.setLoop(THREE.LoopOnce, 1);
    this.dieAction.clampWhenFinished = true;

    this.mixer.addEventListener('finished', (e) => {
      if (e.action === this.dieAction) {
        this.isDead = true;
      }
    });

    this.currentAction = this.idleAction;
    this.currentAction.play();

    const healthBarDiv = document.createElement('div');
    healthBarDiv.className = 'health-bar';
    this.healthBarProgress = document.createElement('div');
    this.healthBarProgress.className = 'health-bar-progress';
    healthBarDiv.appendChild(this.healthBarProgress);
    this.healthBar = new CSS2DObject(healthBarDiv);
    this.healthBar.position.set(0, 6.5, 0);
    this.model.add(this.healthBar);

    this.setIdleTimer();
  }

  public get position(): THREE.Vector3 {
    return this.model.position;
  }

  private setIdleTimer() {
    this.idleTimer = Math.random() * 5 + 2; // Idle for 2-7 seconds
  }

  public takeDamage(amount: number) {
    if (this.isDead) return;
    this.health -= amount;
    if (this.health <= 0) {
      this.health = 0;
      this.state = 'dead';
      this.isDying = true;
      this.isTargeted = false;
      this.switchToAction('die', false);
      this.healthBar.visible = false;
      console.log('Monster is dead');
    } else {
      this._updateHealthBar();
    }
  }

  private _updateHealthBar() {
    this.healthBar.visible = this.health < this.maxHealth;
    this.healthBarProgress.style.width = `${(this.health / this.maxHealth) * 100}%`;
  }

  public attack(targetCharacter: Character) {
    this._targetFunction = () => targetCharacter.position;
    this._actionFunction = (timeStep: number) => {
      if (targetCharacter.isDead || targetCharacter.isDying) {
        return true; // Target is dead, action is done
      }
      if (Date.now() - this.lastAttackTime > this.attackCooldown * 1000) {
        targetCharacter.takeDamage(10);
        this.lastAttackTime = Date.now();
      }
      return false; // Action is not done until target is dead
    };
    this.targetDesiredDist = 2;
    this.targetMaxDist = 5;
    this.targetReached = false;
    this.state = 'attacking';
  }

  public moveToPosition(position: THREE.Vector3) {
    this._targetFunction = () => position;
    this._actionFunction = null; // No specific action, just move
    this.targetDesiredDist = 2;
    this.targetMaxDist = 5;
    this.targetReached = false;
    this.state = 'wandering'; // Or a new 'moving' state if preferred
  }

  update(timeStep: number) {
    if (this.isDead) {
      this.mixer.update(timeStep);
      return;
    }

    if (this._targetFunction) {
      const targetPosition = this._targetFunction();
      const distance = this.model.position.distanceTo(targetPosition);

      this.model.lookAt(targetPosition);

      if (!this.targetReached && distance <= this.targetDesiredDist) {
        this.targetReached = true;
      } else if (this.targetReached && distance > this.targetMaxDist) {
        this.targetReached = false;
      }

      if (this.targetReached) {
        if (this._actionFunction) {
          const actionDone = this._actionFunction(timeStep);
          if (actionDone) {
            this._targetFunction = null;
            this._actionFunction = null;
            this.targetReached = false;
            this.state = 'idle'; // Reset state after action is done
          }
        }
        this.switchToAction('attack'); // Monster uses attack animation for action
      } else {
        // Move towards target
        const direction = new THREE.Vector3().subVectors(targetPosition, this.model.position);
        direction.normalize();
        this.model.position.add(direction.multiplyScalar(this.speed * timeStep));
        this.switchToAction('walk');
      }
    } else {
      // Monster AI when no specific target/action
      if (this.state === 'idle') {
        this.idleTimer -= timeStep;
        if (this.idleTimer <= 0) {
          this.state = 'wandering';
          this.setNewWanderTarget();
        }
      } else if (this.state === 'wandering') {
        const targetFunc = this._targetFunction;
        if (targetFunc) {
          const targetPosition = (targetFunc as () => THREE.Vector3)(); // Call targetFunc here, now it's guaranteed not null
          // If setNewWanderTarget failed to find a point, or if it reached the point
          if (this.position.distanceTo(targetPosition) < 0.1) {
            this.state = 'idle';
            this.setIdleTimer();
            this._targetFunction = null;
          }
        } else {
          this.state = 'idle';
          this.setIdleTimer();
          this._targetFunction = null;
        }
      }
      this.switchToAction('idle');
    }

    this.raycaster.set(new THREE.Vector3(this.model.position.x, 10, this.model.position.z), new THREE.Vector3(0, -1, 0));
    const intersects = this.raycaster.intersectObjects(this.scene.children, true);
    const groundIntersection = intersects.find((intersect) => intersect.object.name.includes('Ground'));
    if (groundIntersection) {
      this.model.position.y = groundIntersection.point.y;
    }

    this._updateHealthBar();
    this.mixer.update(timeStep);
  }

  private setNewWanderTarget() {
    const angle = Math.random() * Math.PI * 2;
    const radius = Math.random() * this.wanderRadius;
    const x = this.spawnPoint.x + Math.cos(angle) * radius;
    const z = this.spawnPoint.z + Math.sin(angle) * radius;

    this.raycaster.set(new THREE.Vector3(x, 20, z), new THREE.Vector3(0, -1, 0));
    const intersects = this.raycaster.intersectObjects(this.scene.children, true);
    const groundIntersection = intersects.find((intersect) => intersect.object.name.includes('Ground'));

    if (groundIntersection) {
      this.moveToPosition(groundIntersection.point); // Move to the wander point
    } else {
      this._targetFunction = null; // No valid wander target found
    }
  }

  public switchToAction(actionName: 'idle' | 'walk' | 'attack' | 'die', loop: boolean = true) {
    let action: THREE.AnimationAction;
    switch (actionName) {
      case 'idle':
        action = this.idleAction;
        break;
      case 'walk':
        action = this.walkAction;
        break;
      case 'attack':
        action = this.attackAction;
        break;
      case 'die':
        action = this.dieAction;
        break;
    }

    if (this.currentAction === action) {
      return;
    }

    this.currentAction.fadeOut(0.2);
    action.reset().setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity).fadeIn(0.2).play();
    this.currentAction = action;
  }
}
