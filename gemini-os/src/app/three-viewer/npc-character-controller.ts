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
    if (!this.character.target) {
      for (const monster of this.world.monsters) {
        const distance = this.character.position.distanceTo(monster.position);
        if (distance <= 20 && !monster.isDead) {
          this.character.setTarget(monster, () => this.attackMonster(monster));
          break;
        }
      }
    }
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
}
