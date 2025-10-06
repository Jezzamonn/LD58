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
    // The character's update method now handles movement and actions based on its target.
    // The controller's update method is primarily for decision-making.
    if (this.character.isDead) {
      return;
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
        this.character.setTarget(intersection.object.position, () => this.openDoor(intersection.object));
        return;
      }

      const character = intersection.object.userData['character'] as Character;
      if (character && character !== this.character) {
        return character.playerAccount;
      }

      const monster = intersection.object.userData['monster'] as Monster;
      if (monster) {
        this.character.setTarget(monster, () => this.attackMonster(monster));
        monster.setAttackTarget(this.character);
        return;
      }

      if (intersection.object.name.includes('Ground')) {
        this.character.setTarget(intersection.point, null);
        return;
      }
    }
    return;
  }

  private attackMonster(monster: Monster) {
    if (this.character.isDead || monster.isDead || monster.isDying) {
      this.character.setTarget(null, null);
      return;
    }

    if (Date.now() - this.character.lastAttackTime > this.character.attackCooldown * 1000) {
      const damage = this.character.playerAccount.level * 10;
      monster.takeDamage(damage);
      this.character.lastAttackTime = Date.now();

      if (monster.isDying) {
        this.playerAccountService.updatePlayerAccounts((accounts: PlayerAccount[]) => {
          const account = accounts.find((a: PlayerAccount) => a.objectId === this.character.playerAccount.objectId);
          if (account) {
            account.inventory = { ...account.inventory, gold: account.inventory.gold + 5 };
          }
        });
        this.character.setTarget(null, null);
      }
    }
  }

  private openDoor(doorObject: THREE.Object3D) {
    const playerAccount = this.character.playerAccount;
    if (playerAccount.inventory.keys > 0) {
      const newInventory = { ...playerAccount.inventory, keys: playerAccount.inventory.keys - 1 };
      this.world.scene.remove(doorObject);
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
      this.character.setTarget(null, null);
    } else {
      if (this.showMessage) {
        this.showMessage('You need a key to open this door!');
      }
      this.character.setTarget(null, null);
    }
  }
}
