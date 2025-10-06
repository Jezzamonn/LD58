import * as THREE from 'three';
import { Updatable } from './updatable';
import { PlayerAccount } from '../player-data';
import { CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { Monster } from './monster';
import { PlayerAccountService } from '../player-account.service';
import { CharacterController } from './character-controller';


export class Character implements Updatable {
  public target: THREE.Vector3 | Monster | null = null;
  public targetAction: (() => void) | null = null;
  public speed = 15;
  private raycaster = new THREE.Raycaster();

  private mixer: THREE.AnimationMixer;
  private idleAction: THREE.AnimationAction;
  private walkAction: THREE.AnimationAction;
  private actionAction: THREE.AnimationAction;
  private dieAction: THREE.AnimationAction;
  private currentAction: THREE.AnimationAction;
  public usernameLabel!: CSS2DObject;
  private healthBar!: CSS2DObject;
  public healthBarProgress!: HTMLDivElement;

  public health = 100;
  public maxHealth = 100;
  public attackCooldown = 1;
  public lastAttackTime = 0;
  public lastActionTime = 0; // New property to track when the last action was performed
  public minActionDuration = 0.5; // New property: minimum time in seconds to stay in action state
  public isDead = false;
  public isDying = false;
  public lastMonsterSearchTime = 0;
  public monsterSearchCooldown = 0;

  constructor(public model: THREE.Object3D, private scene: THREE.Object3D, private animations: THREE.AnimationClip[], public playerAccount: PlayerAccount, private playerAccountService: PlayerAccountService, private controller: CharacterController) {
    this.model.traverse((node) => {
      node.userData['character'] = this;
    });

    const hairObjects: THREE.Object3D[] = [];
    this.model.traverse((node) => {
      if (node.name.includes('Hair')) {
        hairObjects.push(node);
      }
    });

    let selectedHair: THREE.Object3D | undefined;
    if (hairObjects.length > 0) {
      selectedHair = hairObjects[Math.floor(Math.random() * hairObjects.length)];
      for (const hair of hairObjects) {
        if (hair !== selectedHair) {
          hair.parent?.remove(hair);
        }
      }
    }

    if (selectedHair && (selectedHair as THREE.Mesh).isMesh) {
      const hairMesh = selectedHair as THREE.Mesh;
      const hairMaterial = new THREE.MeshStandardMaterial({ color: new THREE.Color(this.playerAccount.hairColor) });
      hairMesh.material = hairMaterial;
    }

    const labelDiv = document.createElement('div');
    labelDiv.className = 'username-label';
    labelDiv.textContent = `${this.playerAccount.username} (Lvl ${this.playerAccount.level})`;
    labelDiv.style.color = this.playerAccount.color;

    this.usernameLabel = new CSS2DObject(labelDiv);
    this.usernameLabel.position.set(0, 7, 0);
    this.model.add(this.usernameLabel);

    const healthBarDiv = document.createElement('div');
    healthBarDiv.className = 'health-bar';
    this.healthBarProgress = document.createElement('div');
    this.healthBarProgress.className = 'health-bar-progress';
    healthBarDiv.appendChild(this.healthBarProgress);
    this.healthBar = new CSS2DObject(healthBarDiv);
    this.healthBar.position.set(0, 6.5, 0);
    this.model.add(this.healthBar);

    this.model.traverse((node) => {
      if ((node as THREE.Mesh).isMesh && node.name.includes('Body')) {
        const mesh = node as THREE.Mesh;
        mesh.geometry = mesh.geometry.clone();
        mesh.material = Array.isArray(mesh.material)
          ? mesh.material.map((m) => m.clone())
          : (mesh.material as THREE.Material).clone();
        const uv = mesh.geometry.attributes['uv'] as THREE.BufferAttribute;
        if (uv) {
          const newUv = uv.clone();
          for (let i = 0; i < newUv.array.length; i += 2) {
            newUv.array[i] += this.playerAccount.uvShift.x;
            newUv.array[i + 1] += this.playerAccount.uvShift.y;
          }
          mesh.geometry.setAttribute('uv', newUv);
          newUv.needsUpdate = true;
        }
      }
    });

    this.mixer = new THREE.AnimationMixer(this.model);

    const idleClip = THREE.AnimationClip.findByName(this.animations, 'Idle');
    if (!idleClip) throw new Error("Animation 'Idle' not found!");
    this.idleAction = this.mixer.clipAction(idleClip);

    const walkClip = THREE.AnimationClip.findByName(this.animations, 'Walk');
    if (!walkClip) throw new Error("Animation 'Walk' not found!");
    this.walkAction = this.mixer.clipAction(walkClip);

    const actionClip = THREE.AnimationClip.findByName(this.animations, 'Action');
    if (!actionClip) throw new Error("Animation 'Action' not found!");
    this.actionAction = this.mixer.clipAction(actionClip);

    const dieClip = THREE.AnimationClip.findByName(this.animations, 'Die');
    if (!dieClip) throw new Error("Animation 'Die' not found!");
    this.dieAction = this.mixer.clipAction(dieClip);
    this.dieAction.setLoop(THREE.LoopOnce, 1);
    this.dieAction.clampWhenFinished = true;

    this.currentAction = this.idleAction;
    this.currentAction.play();
  }

  public dispose() {
    this.model.remove(this.usernameLabel);
    this.model.remove(this.healthBar);
  }

  public get position(): THREE.Vector3 {
    return this.model.position;
  }

  public setTarget(target: THREE.Vector3 | Monster | null, action: (() => void) | null) {
    this.target = target;
    this.targetAction = action;
    this.lastActionTime = 0; // Reset action time when target changes
  }

  public healToFull() {
    this.health = this.maxHealth;
    this.healthBarProgress.style.width = `${(this.health / this.maxHealth) * 100}%`;
    this.healthBar.visible = false;
    console.log(`Character ${this.playerAccount.username} healed to full health.`);
  }

  public takeDamage(amount: number) {
    if (this.isDead) return;
    this.health -= amount;
    if (this.health <= 0) {
      this.health = 0;
      this.isDead = true;
      this.isDying = true;
      this.switchToAction('die', false);
      this.healthBar.visible = false;
      console.log('Character is dead');
    } else {
    }
  }

  public switchToAction(actionName: 'idle' | 'walk' | 'action' | 'die', loop: boolean = true) {
    let action: THREE.AnimationAction;
    switch (actionName) {
      case 'idle':
        action = this.idleAction;
        break;
      case 'walk':
        action = this.walkAction;
        break;
      case 'action':
        action = this.actionAction;
        break;
      case 'die':
        action = this.dieAction;
        break;
    }

    if (this.currentAction === action) return;

    this.currentAction.fadeOut(0.2);
    action.reset().setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity).fadeIn(0.2).play();
    this.currentAction = action;
  }

  update(timeStep: number) {
    if (this.isDead) {
      this.mixer.update(timeStep);
      return;
    }

    if (this.target) {
      let targetPosition: THREE.Vector3;
      let attackRange = 5; // Default attack range

      if (this.target instanceof Monster) {
        targetPosition = this.target.position;
        // If the monster is dead or dying, clear the target
        if (this.target.isDead || this.target.isDying) {
          this.setTarget(null, null);
          this.switchToAction('idle');
          return;
        }
      } else {
        targetPosition = this.target;
        attackRange = 1; // Closer range for non-monster targets
      }

      const distance = this.position.distanceTo(targetPosition);

      // Determine if we should be in the action state
      const shouldBeInActionState = distance <= attackRange;

      // Determine if we are currently in the action state
      const inActionState = this.currentAction === this.actionAction;
      const timeSinceLastAction = (Date.now() / 1000) - this.lastActionTime;

      // If we are in action state and haven't met the minimum duration, stay in action state
      if (inActionState && timeSinceLastAction < this.minActionDuration) {
        // Stay in action state
        this.switchToAction('action');
        this.model.lookAt(targetPosition);
        if (this.targetAction) {
          this.targetAction();
        }
      } else if (shouldBeInActionState) {
        // Transition to action state or continue action state if min duration met
        if (!inActionState) {
          this.lastActionTime = Date.now() / 1000; // Record time when entering action state
        }
        if (this.target instanceof Monster) {
          this.switchToAction('action');
        } else {
          this.switchToAction('idle'); // For non-monster targets, just idle
        }
        this.model.lookAt(targetPosition);
        if (this.targetAction) {
          this.targetAction();
        }
      } else {
        // Not in action range and not forced to stay in action state, so walk
        this.switchToAction('walk');
        const direction = new THREE.Vector3().subVectors(targetPosition, this.model.position);
        direction.normalize();
        this.model.position.add(direction.multiplyScalar(this.speed * timeStep));
        this.model.lookAt(targetPosition);
      }
    } else {
      this.switchToAction('idle');
    }

    this.controller.update(timeStep);

    this.raycaster.set(new THREE.Vector3(this.model.position.x, 10, this.model.position.z), new THREE.Vector3(0, -1, 0));
    const intersects = this.raycaster.intersectObjects(this.scene.children, true);
    const groundIntersection = intersects.find((intersect) => intersect.object.name.includes('Ground'));
    if (groundIntersection) {
      this.model.position.y = groundIntersection.point.y;
    }

    this.healthBar.visible = this.health < this.maxHealth;
    this.healthBarProgress.style.width = `${(this.health / this.maxHealth) * 100}%`;

    this.mixer.update(timeStep);
  }
}
