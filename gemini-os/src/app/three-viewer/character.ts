import * as THREE from 'three';
import { Updatable } from './updatable';
import { PlayerAccount } from '../player-data';
import { CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { Monster } from './monster';
import { World } from './world';
import { PlayerAccountService } from '../player-account.service';
import { CharacterController } from './character-controller';

export class Character implements Updatable {
  public speed = 20;
  private raycaster = new THREE.Raycaster();

  public mixer: THREE.AnimationMixer;
  public idleAction: THREE.AnimationAction;
  public walkAction: THREE.AnimationAction;
  public actionAction: THREE.AnimationAction;
  private dieAction: THREE.AnimationAction;
  public currentAction: THREE.AnimationAction;
  public usernameLabel!: CSS2DObject;
  private healthBar!: CSS2DObject;
  public healthBarProgress!: HTMLDivElement;

  public health = 100;
  public maxHealth = 100;
  public attackCooldown = 1;
  public lastAttackTime = 0;
  public isDead = false;
  public isDying = false;
  public lastMonsterSearchTime = 0;
  public monsterSearchCooldown = 0;

  private _spawnPoint: THREE.Vector3;

  // New properties for targeting and actions
  private _targetFunction: (() => THREE.Vector3) | null = null;
  private _actionFunction: ((timeStep: number) => boolean) | null = null; // Returns true if action is done

  public hasTarget(): boolean {
    return !!this._targetFunction;
  }

  public useKeyOnDoor(doorObject: THREE.Object3D, showMessage: ((message: string) => void) | undefined, world: World) {
    this._targetFunction = () => doorObject.position;
    this._actionFunction = (timeStep: number) => {
      const playerAccount = this.playerAccount;
      if (playerAccount.inventory.keys > 0) {
        const newInventory = { ...playerAccount.inventory, keys: playerAccount.inventory.keys - 1 };
        world.scene.remove(doorObject);
        world.doorsOpened++;
        this.playerAccountService.updatePlayerAccounts(accounts => {
          const account = accounts.find(a => a.objectId === playerAccount.objectId);
          if (account) {
            account.inventory = newInventory;
          }
        });
        if (showMessage) {
          showMessage(`Door opened! Keys left: ${playerAccount.inventory.keys}, Doors opened: ${world.doorsOpened}`);
        }
        return true; // Action done
      } else {
        if (showMessage) {
          showMessage('You need a key to open this door!');
        }
        return true; // Action done, but failed
      }
    };
    this.targetDesiredDist = 5;
    this.targetMaxDist = 10; // A small buffer
    this.targetReached = false;
  }
  public targetDesiredDist: number = 0;
  public targetMaxDist: number = 0;
  public targetReached: boolean = false;

  constructor(public model: THREE.Object3D, private scene: THREE.Object3D, private animations: THREE.AnimationClip[], public playerAccount: PlayerAccount, private playerAccountService: PlayerAccountService, private controller: CharacterController) {
    this._spawnPoint = this.model.position.clone();
    console.log("init player", playerAccount, this._spawnPoint)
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

    const labelHeight = 10;
    this.usernameLabel = new CSS2DObject(labelDiv);
    const extraOffset = 1500 / window.innerHeight;
    this.usernameLabel.position.set(0, labelHeight + extraOffset, 0);
    this.model.add(this.usernameLabel);

    const healthBarDiv = document.createElement('div');
    healthBarDiv.className = 'health-bar';
    this.healthBarProgress = document.createElement('div');
    this.healthBarProgress.className = 'health-bar-progress';
    healthBarDiv.appendChild(this.healthBarProgress);
    this.healthBar = new CSS2DObject(healthBarDiv);
    this.healthBar.position.set(0, labelHeight, 0);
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

  public healToFull() {
    this.health = this.maxHealth;
    this._updateHealthBar();
    console.log(`Character ${this.playerAccount.username} healed to full health.`);
  }

  public takeDamage(amount: number) {
    if (this.isDead) return;
    this.health -= amount;
    this._updateHealthBar();
    if (this.health <= 0) {
      this.health = 0;
      this.isDead = true;
      this.isDying = true;
      this.switchToAction('die', false);
      this.healthBar.visible = false;
      console.log('Character is dead');
    }
  }

  private _updateHealthBar() {
    this.healthBar.visible = this.health < this.maxHealth;
    this.healthBarProgress.style.width = `${(this.health / this.maxHealth) * 100}%`;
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

  public attack(target: Monster) {
    this._targetFunction = () => target.position;
    this._actionFunction = (timeStep: number) => {
      target.isTargeted = true;
      if (target.isDead || target.isDying) {
        return true; // Target is dead, action is done
      }
      this.switchToAction('action');
      if (Date.now() - this.lastAttackTime > this.attackCooldown * 1000) {
        const damage = 10 + this.playerAccount.level * 0.7;
        const wasDeadBefore = target.isDying
        target.takeDamage(damage);
        if (target.isDying && !wasDeadBefore) {
          const newInventory = { ...this.playerAccount.inventory, gold: this.playerAccount.inventory.gold + 5 };
          this.playerAccountService.updatePlayerAccounts(accounts => {
            const account = accounts.find(a => a.objectId === this.playerAccount.objectId);
            if (account) {
              account.inventory = newInventory;
            }
          });
        }
        this.lastAttackTime = Date.now();
      }
      return false; // Action is not done until target is dead
    };
    this.targetDesiredDist = 2;
    this.targetMaxDist = 5;
    this.targetReached = false;

    // Monsters attack the player back. This might need to move if attacking is more complicated.
    target.attack(this);
  }

  public moveToPosition(position: THREE.Vector3) {
    this._targetFunction = () => position;
    this._actionFunction = null; // No specific action, just move
    this.targetDesiredDist = 2;
    this.targetMaxDist = 5;
    this.targetReached = false;
  }

  public respawn() {
    this.model.position.copy(this._spawnPoint);
    this.healToFull();
    this._targetFunction = null;
    this._actionFunction = null;
    this.isDead = false;
    this.isDying = false;
    this.switchToAction('idle');
    this.healthBar.visible = true;
  }

  update(timeStep: number) {
    this.controller.update(timeStep);

    if (this.isDead || this.isDying) {
      this.mixer.update(timeStep);
      this._updateHealthBar();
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
        let actionDone = true;
        if (this._actionFunction) {
          actionDone = this._actionFunction(timeStep);
        }

        if (actionDone) {
          this._targetFunction = null;
          this._actionFunction = null;
          this.targetReached = false;
          console.log('reached point!');
          this.switchToAction('idle');
        }
      } else {
        // Move towards target
        const direction = new THREE.Vector3().subVectors(targetPosition, this.model.position);
        direction.normalize();
        this.model.position.add(direction.multiplyScalar(this.speed * timeStep));
        this.switchToAction('walk');
      }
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
}
