import * as THREE from 'three';
import { Updatable } from './updatable';
import { PlayerAccount } from '../player-data';
import { CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { Monster } from './monster';


export class Character implements Updatable {
  private targetPosition: THREE.Vector3 | null = null;
  public attackTarget: Monster | null = null;
  private speed = 15;
  private raycaster = new THREE.Raycaster();

  private mixer: THREE.AnimationMixer;
  private idleAction: THREE.AnimationAction;
  private walkAction: THREE.AnimationAction;
  private actionAction: THREE.AnimationAction;
  private dieAction: THREE.AnimationAction;
  private currentAction: THREE.AnimationAction;
  public usernameLabel!: CSS2DObject;
  private healthBar!: CSS2DObject;
  private healthBarProgress!: HTMLDivElement;

  public health = 100;
  public maxHealth = 100;
  private attackCooldown = 1;
  private lastAttackTime = 0;
  public isDead = false;
  public isDying = false;
  public lastMonsterSearchTime = 0;
  public monsterSearchCooldown = 0;

  constructor(public model: THREE.Object3D, private scene: THREE.Object3D, private animations: THREE.AnimationClip[], public playerAccount: PlayerAccount) {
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
    labelDiv.textContent = this.playerAccount.username;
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

  public get position(): THREE.Vector3 {
    return this.model.position;
  }

  public setTargetPosition(position: THREE.Vector3) {
    if (this.isDead) return;
    this.targetPosition = position;
    this.attackTarget = null;
  }

  public setAttackTarget(monster: Monster) {
    if (this.isDead) return;
    console.log('Character attacking monster', monster);
    this.attackTarget = monster;
    this.targetPosition = monster.position;
    monster.setAttackTarget(this);
    monster.isTargeted = true;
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
      this.switchToAction(this.dieAction, false);
      this.healthBar.visible = false;
      console.log('Character is dead');
    } else {
      console.log(`Character health: ${this.health}/${this.maxHealth}`);
    }
  }

  private switchToAction(action: THREE.AnimationAction, loop: boolean = true) {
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

    if (this.attackTarget) {
      if (this.attackTarget.isDead || this.attackTarget.isDying) {
        this.healToFull();
        this.attackTarget = null;
        this.targetPosition = null;
      } else {
        const distance = this.position.distanceTo(this.attackTarget.position);
        if (distance > 5) {
          this.switchToAction(this.walkAction);
          const direction = new THREE.Vector3().subVectors(this.attackTarget.position, this.model.position);
          direction.normalize();
          this.model.position.add(direction.multiplyScalar(this.speed * timeStep));
          this.model.lookAt(this.attackTarget.position);
        } else {
          this.switchToAction(this.actionAction);
          this.model.lookAt(this.attackTarget.position);
          if (Date.now() - this.lastAttackTime > this.attackCooldown * 1000) {
            console.log('Character dealing damage');
            this.attackTarget.takeDamage(10);
            this.lastAttackTime = Date.now();
          }
        }
      }
    } else if (this.targetPosition) {
      this.switchToAction(this.walkAction);
      const direction = new THREE.Vector3().subVectors(this.targetPosition, this.model.position);
      if (direction.length() > 1.5 * this.speed * timeStep) {
        direction.normalize();
        this.model.position.add(direction.multiplyScalar(this.speed * timeStep));
        this.model.lookAt(this.targetPosition);
      } else {
        this.targetPosition = null;
      }
    } else {
      this.switchToAction(this.idleAction);
    }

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
