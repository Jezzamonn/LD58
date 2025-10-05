import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { Character } from './character';
import { Monster } from './monster';
import { Updatable } from './updatable';
import { PlayerAccountService } from '../player-account.service';
import { PlayerAccount } from '../player-data';
import { firstValueFrom, take } from 'rxjs';

import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';

export class World implements Updatable {
  public scene!: THREE.Object3D;
  public characters: Character[] = [];
  public monsters: Monster[] = [];
  public doorsOpened: number = 0;

  public playerCharacter: Character | undefined;
  private playerObjectId: string | undefined;

  private characterModel!: THREE.Group;
  private animations!: THREE.AnimationClip[];
  private monsterModel!: THREE.Group;
  private monsterAnimations!: THREE.AnimationClip[];
  private spawnPoints: { [key: string]: THREE.Vector3 } = {};
  private monsterSpawnPoints: THREE.Vector3[] = [];
  private lastMonsterSpawnTime = 0;
  private monsterSpawnCooldown = 5; // 5 seconds

  constructor(
    private playerAccountService: PlayerAccountService,
  ) { }

  public async initialize(playerObjectId?: string): Promise<void> {
    this.playerObjectId = playerObjectId;
    const loader = new GLTFLoader();
    const worldGltf = await loader.loadAsync('public/mesh/world.glb');
    this.scene = worldGltf.scene;

    const characterGltf = await loader.loadAsync('public/mesh/character.glb');
    this.characterModel = characterGltf.scene;
    this.animations = characterGltf.animations;
    console.log('Character animations:', this.animations.map(a => a.name));

    const monsterGltf = await loader.loadAsync('public/mesh/monster.glb');
    this.monsterModel = monsterGltf.scene;
    this.monsterAnimations = monsterGltf.animations;
    console.log('Monster animations:', this.monsterAnimations.map(a => a.name));

    this.scene.traverse((object) => {
      if (object.name && (object.name.includes('Spawn') || object.name.startsWith('Player'))) {
        const spawnPointPosition = new THREE.Vector3();
        object.getWorldPosition(spawnPointPosition);
        this.spawnPoints[object.name] = spawnPointPosition;
        object.visible = false;
      }

      if (object.name.includes('Monster')) {
        const monsterSpawnPoint = new THREE.Vector3();
        object.getWorldPosition(monsterSpawnPoint);
        this.monsterSpawnPoints.push(monsterSpawnPoint);
        object.visible = false;
      }
    });

    const playerAccounts = await firstValueFrom(this.playerAccountService.playerAccounts$.pipe(take(1)));
    this.updateCharacters(playerAccounts);

    this.playerAccountService.playerAccounts$.subscribe(accounts => {
      this.updateCharacters(accounts);
    });
  }

  private updateCharacters(accounts: PlayerAccount[]): void {
    for (const account of accounts) {
      if (!this.characters.find(c => c.playerAccount.objectId === account.objectId)) {
        // Only create NPCs here
        if (this.spawnPoints[account.objectId]) {
            const characterObject = SkeletonUtils.clone(this.characterModel);
            const character = new Character(characterObject, this.scene, this.animations, account, this.playerAccountService);

            const spawnPoint = this.spawnPoints[account.objectId];
            character.position.copy(spawnPoint);

            this.characters.push(character);
            this.scene.add(characterObject);
        }
      }
    }
  }

  public setPlayer(player: PlayerAccount) {
    this.playerObjectId = player.objectId;
    const existingCharacter = this.characters.find(c => c.playerAccount.objectId === player.objectId);
    if (existingCharacter) {
      this.scene.remove(existingCharacter.model);
      this.characters = this.characters.filter(c => c !== existingCharacter);
    }

    const characterObject = SkeletonUtils.clone(this.characterModel);
    const character = new Character(characterObject, this.scene, this.animations, player, this.playerAccountService);

    const spawnPoint = this.spawnPoints['Spawn'];
    if (spawnPoint) {
      character.position.copy(spawnPoint);
    }

    this.characters.push(character);
    this.scene.add(characterObject);
    this.playerCharacter = character;
  }

  public removePlayer() {
    if (this.playerCharacter) {
      const playerAccount = this.playerCharacter.playerAccount;
      playerAccount.lastPosition = {
        x: this.playerCharacter.position.x,
        y: this.playerCharacter.position.y,
        z: this.playerCharacter.position.z,
      };
      // Remove ANY character the player is controlling, including characters that were previously NPCs.
      this.scene.remove(this.playerCharacter.model);
      this.characters = this.characters.filter(c => c !== this.playerCharacter);
    }
    this.playerCharacter = undefined;
    this.playerObjectId = undefined;
  }

  public getCharacters(): Character[] {
    return this.characters;
  }

  public update(timeStep: number): void {
    const currentTime = Date.now() / 1000; // Convert to seconds

    if (currentTime - this.lastMonsterSpawnTime > this.monsterSpawnCooldown) {
      if (this.monsters.length < 6) {
        const availableSpawnPoints = this.monsterSpawnPoints.filter(point => {
          // Check if any monster is already very close to this spawn point
          return !this.monsters.some(monster => monster.position.distanceTo(point) < 5);
        });

        if (availableSpawnPoints.length > 0) {
          const randomIndex = Math.floor(Math.random() * availableSpawnPoints.length);
          const spawnPoint = availableSpawnPoints[randomIndex];

          const monsterObject = SkeletonUtils.clone(this.monsterModel);
          const monster = new Monster(monsterObject, this.scene, this.monsterAnimations);
          monster.position.copy(spawnPoint);

          this.monsters.push(monster);
          this.scene.add(monsterObject);
          console.log('Spawned a new monster!');
        }
      }
      this.lastMonsterSpawnTime = currentTime;
    }

    for (const character of this.characters) {
      if (character === this.playerCharacter) {
        character.update(timeStep);
        continue;
      }

      if (character.playerAccount.objectId === 'PlayerNoob' || character.playerAccount.objectId === 'PlayerPro') {
        if (!character.attackTarget || character.attackTarget.isDead) {
          const currentTime = Date.now();
          if (currentTime - character.lastMonsterSearchTime > character.monsterSearchCooldown * 1000) {
            let closestMonster: Monster | null = null;
            let minDistance = Infinity;

            for (const monster of this.monsters) {
              if (!monster.isDead && !monster.isTargeted) {
                const distance = character.position.distanceTo(monster.position);
                if (distance < minDistance) {
                  minDistance = distance;
                  closestMonster = monster;
                }
              }
            }

            if (closestMonster) {
              character.setAttackTarget(closestMonster);
            }
            character.lastMonsterSearchTime = currentTime;
            character.monsterSearchCooldown = Math.random() * 10 + 5; // Random cooldown between 5 and 15 seconds
          }
        }
      }
      character.update(timeStep);
    }
    for (const monster of this.monsters) {
      monster.update(timeStep);
    }
  }
}
