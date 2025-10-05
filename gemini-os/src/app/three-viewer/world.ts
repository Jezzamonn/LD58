import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { Character } from './character';
import { Updatable } from './updatable';
import { PlayerAccountService } from '../player-account.service';
import { PlayerAccount } from '../player-data';
import { firstValueFrom, take } from 'rxjs';

import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';

export class World implements Updatable {
  public scene!: THREE.Object3D;
  public characters: Character[] = [];

  public playerCharacter: Character | undefined;
  private playerObjectId!: string;

  private characterModel!: THREE.Group;
  private animations!: THREE.AnimationClip[];
  private spawnPoints: { [key: string]: THREE.Vector3 } = {};

  constructor(
    private playerAccountService: PlayerAccountService,
  ) { }

  public async initialize(playerObjectId: string): Promise<void> {
    this.playerObjectId = playerObjectId;
    const loader = new GLTFLoader();
    const worldGltf = await loader.loadAsync('public/mesh/world.glb');
    this.scene = worldGltf.scene;

    const characterGltf = await loader.loadAsync('public/mesh/character.glb');
    this.characterModel = characterGltf.scene;
    this.animations = characterGltf.animations;

    this.scene.traverse((object) => {
      if (object.name && (object.name.includes('Spawn') || object.name.startsWith('Player'))) {
        const spawnPointPosition = new THREE.Vector3();
        object.getWorldPosition(spawnPointPosition);
        this.spawnPoints[object.name] = spawnPointPosition;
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
        const characterObject = SkeletonUtils.clone(this.characterModel);
        const character = new Character(characterObject, this.scene, this.animations, account);

        const spawnPoint = this.spawnPoints[account.objectId] ?? this.spawnPoints['Spawn'];
        if (spawnPoint) {
          console.log(`Spawning ${account.username} at`, spawnPoint);
          character.position.x = spawnPoint.x;
          character.position.y = spawnPoint.y;
          character.position.z = spawnPoint.z;
        }

        this.characters.push(character);
        this.scene.add(characterObject);

        if (account.objectId === this.playerObjectId) {
          this.playerCharacter = character;
        }
      }
    }
  }

  public getCharacters(): Character[] {
    return this.characters;
  }

  public update(timeStep: number): void {
    for (const character of this.characters) {
      character.update(timeStep);
    }
  }
}
