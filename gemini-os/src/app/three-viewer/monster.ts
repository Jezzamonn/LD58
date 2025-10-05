import * as THREE from 'three';
import { Updatable } from './updatable';
import { Character } from './character';
import { CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';

export class Monster implements Updatable {
  private speed = 5;
  private raycaster = new THREE.Raycaster();

  private mixer: THREE.AnimationMixer;
  private idleAction: THREE.AnimationAction;
  private walkAction: THREE.AnimationAction;
  private attackAction: THREE.AnimationAction;
  private dieAction: THREE.AnimationAction;
  private currentAction: THREE.AnimationAction;

  private spawnPoint: THREE.Vector3;
  private wanderRadius = 10;
  private targetPosition: THREE.Vector3 | null = null;
  public state: 'idle' | 'wandering' | 'attacking' | 'dead' = 'idle';
  private idleTimer = 0;

  public health = 100;
  public maxHealth = 100;
  private healthBar!: CSS2DObject;
  private healthBarProgress!: HTMLDivElement;
  public isDead = false;
  public isDying = false;
  public isTargeted = false;

  public attackTarget: Character | null = null;
  private attackCooldown = 2;
  private lastAttackTime = 0;

  constructor(public model: THREE.Object3D, private scene: THREE.Object3D, private animations: THREE.AnimationClip[]) {
    this.model.traverse((node) => {
      node.userData['monster'] = this;
    });

    this.spawnPoint = this.model.position.clone();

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
    if (this.state === 'dead') return;
    this.health -= amount;
    if (this.health <= 0) {
      this.health = 0;
      this.state = 'dead';
      this.isDying = true;
      this.isTargeted = false;
      this.switchToAction(this.dieAction, false);
      this.healthBar.visible = false;
      console.log('Monster is dead');
    } else {
      console.log(`Monster health: ${this.health}/${this.maxHealth}`);
    }
  }

  public setAttackTarget(character: Character) {
    if (this.state === 'dead') return;
    console.log('Monster attacking character', character);
    this.attackTarget = character;
    this.state = 'attacking';
  }

  update(timeStep: number) {
    this.mixer.update(timeStep);

    if (this.state === 'dead') {
      return;
    }

    if (this.state === 'idle') {
      this.idleTimer -= timeStep;
      if (this.idleTimer <= 0) {
        this.state = 'wandering';
        this.setNewWanderTarget();
      }
    }
    else if (this.state === 'wandering') {
      if (this.targetPosition) {
        const direction = this.targetPosition.clone().sub(this.position).normalize();
        const distance = this.position.distanceTo(this.targetPosition);

        if (distance > 0.1) {
          this.position.add(direction.multiplyScalar(this.speed * timeStep));
          this.model.lookAt(this.targetPosition);
          this.switchToAction(this.walkAction);
        } else {
          this.state = 'idle';
          this.setIdleTimer();
          this.switchToAction(this.idleAction);
        }
      }
    } else if (this.state === 'attacking') {
      if (this.attackTarget) {
        if (this.attackTarget.isDead || this.attackTarget.isDying) {
          this.attackTarget = null;
          this.state = 'idle';
          return;
        }
        const distance = this.position.distanceTo(this.attackTarget.position);
        if (distance > 5) {
          const direction = this.attackTarget.position.clone().sub(this.position).normalize();
          this.position.add(direction.multiplyScalar(this.speed * timeStep));
          this.model.lookAt(this.attackTarget.position);
          this.switchToAction(this.walkAction);
        } else {
          this.switchToAction(this.attackAction);
          this.model.lookAt(this.attackTarget.position);
          if (Date.now() - this.lastAttackTime > this.attackCooldown * 1000) {
            console.log('Monster dealing damage');
            this.attackTarget.takeDamage(5);
            this.lastAttackTime = Date.now();
          }
        }
      }
    }

    this.raycaster.set(new THREE.Vector3(this.model.position.x, 10, this.model.position.z), new THREE.Vector3(0, -1, 0));
    const intersects = this.raycaster.intersectObjects(this.scene.children, true);
    const groundIntersection = intersects.find((intersect) => intersect.object.name.includes('Ground'));
    if (groundIntersection) {
      this.model.position.y = groundIntersection.point.y;
    }

    this.healthBar.visible = this.health < this.maxHealth;
    this.healthBarProgress.style.width = `${(this.health / this.maxHealth) * 100}%`;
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
      this.targetPosition = groundIntersection.point;
    } else {
      // Do nothing, try again later.
    }
  }

  private switchToAction(action: THREE.AnimationAction, loop: boolean = true) {
    if (this.currentAction === action) {
      return;
    }

    this.currentAction.fadeOut(0.2);
    action.reset().setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity).fadeIn(0.2).play();
    this.currentAction = action;
  }
}
