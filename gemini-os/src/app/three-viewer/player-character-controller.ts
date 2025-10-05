import * as THREE from 'three';
import { Character } from './character';
import { CharacterController } from './character-controller';
import { World } from './world';
import { createRaycaster } from './three/raycaster';
import { Monster } from './monster';
import { PlayerAccount } from '../player-data';
import { PlayerAccountService } from '../player-account.service';

export class PlayerCharacterController implements CharacterController {
  private camera: THREE.Camera | undefined;
  private scene: THREE.Scene | undefined;
  private renderer: THREE.WebGLRenderer | undefined;
  public showMessage: ((message: string) => void) | undefined;

  constructor(
    private character: Character,
    private world: World,
    private playerAccountService: PlayerAccountService
  ) { }

  setRenderDependencies(camera: THREE.Camera, scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
    this.camera = camera;
    this.scene = scene;
    this.renderer = renderer;
  }

  update(timeStep: number): void {
    // Player character movement and animation logic (can be expanded later)
    if (this.character.isDead) {
      return;
    }

    if (this.character.attackTarget) {
      const distanceToTarget = this.character.position.distanceTo(this.character.attackTarget.position);
      if (distanceToTarget > 20) {
        this.character.attackTarget = null;
        this.character.targetPosition = null;
        return;
      }

      if (this.character.attackTarget.isDead || this.character.attackTarget.isDying) {
        this.character.healToFull();
        if (this.character.attackTarget.isDead) {
          this.playerAccountService.updatePlayerAccounts((accounts: PlayerAccount[]) => {
            const account = accounts.find((a: PlayerAccount) => a.objectId === this.character.playerAccount.objectId);
            if (account) {
              account.inventory = { ...account.inventory, gold: account.inventory.gold + 5 };
            }
          });
        }
        this.character.attackTarget = null;
        this.character.targetPosition = null;
      } else {
        const distance = this.character.position.distanceTo(this.character.attackTarget.position);
        if (distance > 5) {
          this.character.switchToAction('walk');
          const direction = new THREE.Vector3().subVectors(this.character.attackTarget.position, this.character.position);
          direction.normalize();
          this.character.model.position.add(direction.multiplyScalar(this.character.speed * timeStep));
          this.character.model.lookAt(this.character.attackTarget.position);
        } else {
          this.character.switchToAction('action');
          this.character.model.lookAt(this.character.attackTarget.position);
          if (Date.now() - this.character.lastAttackTime > this.character.attackCooldown * 1000) {
            const damage = this.character.playerAccount.level * 10;
            this.character.attackTarget.takeDamage(damage);
            this.character.lastAttackTime = Date.now();

            if (this.character.attackTarget.isDying) {
              this.playerAccountService.updatePlayerAccounts((accounts: PlayerAccount[]) => {
                const account = accounts.find((a: PlayerAccount) => a.objectId === this.character.playerAccount.objectId);
                if (account) {
                  account.inventory = { ...account.inventory, gold: account.inventory.gold + 5 };
                }
              });
            }
          }
        }
      }
    } else if (this.character.targetPosition) {
      this.character.switchToAction('walk');
      const direction = new THREE.Vector3().subVectors(this.character.targetPosition, this.character.position);
      if (direction.length() > 1.5 * this.character.speed * timeStep) {
        direction.normalize();
        this.character.model.position.add(direction.multiplyScalar(this.character.speed * timeStep));
        this.character.model.lookAt(this.character.targetPosition);
      } else {
        this.character.targetPosition = null;
      }
    } else {
      this.character.switchToAction('idle');
    }
  }

  public onCanvasClick(event: MouseEvent): PlayerAccount | undefined {
    if (!this.character || !this.renderer || !this.camera || !this.scene) {
      return;
    }

    const intersects = createRaycaster(
      (this.camera as THREE.PerspectiveCamera),
      this.scene,
      event,
      this.renderer
    );

    if (intersects.length > 0) {
      const intersection = intersects[0];

      if (intersection.object.name.includes('Door')) {
        const playerAccount = this.character.playerAccount;
        if (playerAccount.inventory.keys > 0) {
          const newInventory = { ...playerAccount.inventory, keys: playerAccount.inventory.keys - 1 };
          this.world.scene.remove(intersection.object);
          this.world.doorsOpened++;
          this.playerAccountService.updatePlayerAccounts(accounts => {
            const account = accounts.find(a => a.objectId === playerAccount.objectId);
            if (account) {
              account.inventory = newInventory;
            }
          });
          if (this.showMessage) {
            this.showMessage(`Door opened! Keys left: ${playerAccount.inventory.keys}, Doors opened: ${this.world.doorsOpened}`);
          }
        } else {
          if (this.showMessage) {
            this.showMessage('You need a key to open this door!');
          }
        }
        return;
      }

      const character = intersection.object.userData['character'] as Character;
      if (character && character !== this.character) {
        return character.playerAccount;
      }

      const monster = intersection.object.userData['monster'] as Monster;
      if (monster) {
        this.character.setAttackTarget(monster);
        monster.setAttackTarget(this.character);
        return;
      }

      if (intersection.object.name.includes('Ground')) {
        const groundNumber = parseInt(intersection.object.name.replace('Ground', ''), 10);
        if (groundNumber === this.world.doorsOpened) {
          this.character.setTargetPosition(intersection.point);
        } else {
          if (this.showMessage) {
            this.showMessage(`You need to open ${groundNumber} doors to access this area.`);
          }
        }
      }
    }
    return;
  }
}
