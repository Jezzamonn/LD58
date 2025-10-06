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
        this.character.useKeyOnDoor(intersection.object, this.showMessage, this.world);
        return;
      }

      const character = intersection.object.userData['character'] as Character;
      if (character && character !== this.character) {
        return character.playerAccount;
      }

      const monster = intersection.object.userData['monster'] as Monster;
      if (monster) {
        this.character.attack(monster);
        monster.attack(this.character); // Monster attacks back with default damage
        return;
      }

      if (intersection.object.name.includes('Ground')) {
        const groundName = intersection.object.name;
        const requiredDoors = parseInt(groundName.replace('Ground', ''), 10);

        if (this.world.doorsOpened >= requiredDoors) {
          this.character.moveToPosition(intersection.point);
        } else {
          if (this.showMessage) {
            const needed = requiredDoors - this.world.doorsOpened;
            const doorStr = needed === 1 ? 'door' : 'doors';
            this.showMessage(`You must open ${needed} more ${doorStr} to access this area.`);
          }
        }
        return;
      }
    }
    return;
  }
}
