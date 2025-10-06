import * as THREE from 'three';
import { Character } from './character';
import { CharacterController } from './character-controller';
import { World } from './world';
import { PlayerAccountService } from '../player-account.service';
import { PlayerAccount, Inventory } from '../player-data';
import { Monster } from './monster';

export class NpcCharacterController implements CharacterController {
  constructor(
    private character: Character,
    private world: World,
    private playerAccountService: PlayerAccountService
  ) { }

  update(timeStep: number): void {
    if (this.character.isDead) {
      return;
    }

    // Monster targeting logic
    if (!this.character.hasTarget()) {
      for (const monster of this.world.monsters) {
        const distance = this.character.position.distanceTo(monster.position);
        if (distance <= 20 && !monster.isDead && !monster.isDying) {
          this.character.attack(monster);
          break;
        }
      }
    }
  }
}
