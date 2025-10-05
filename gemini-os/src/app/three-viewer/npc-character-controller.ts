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

    // Monster targeting logic (moved from game.ts)
    if (!this.character.attackTarget) {
      for (const monster of this.world.monsters) {
        const distance = this.character.position.distanceTo(monster.position);
        if (distance <= 20 && !monster.isDead) {
          this.character.setAttackTarget(monster);
          break;
        }
      }
    }

    // Attack logic (moved from character.ts)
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
}
