import * as THREE from 'three';
import { Character } from './character';
import { CharacterController } from './character-controller';
import { World } from './world';
import { PlayerAccountService } from '../player-account.service';
import { PlayerAccount, Inventory } from '../player-data';
import { Monster } from './monster';

export class NpcCharacterController implements CharacterController {

  targetingCooldown = 0;

  constructor(
    private character: Character,
    private world: World,
    private playerAccountService: PlayerAccountService
  ) { }

  update(timeStep: number): void {
    if (this.targetingCooldown > 0) {
      this.targetingCooldown -= timeStep;
      return;
    }
    this.targetingCooldown = 2 + 3 * Math.random();

    if (this.character.isDead || this.character.isDying) {
      this.character.respawn();
      return;
    }

    // Monster targeting logic
    if (!this.character.hasTarget()) {
      for (const monster of this.world.monsters) {
        const distance = this.character.position.distanceTo(monster.position);
        if (distance <= 50 && !monster.isDead && !monster.isDying && !monster.isTargeted) {
          this.character.attack(monster);
          break;
        }
      }
    }
  }
}
