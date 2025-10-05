import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { Character } from './character';
import { Updatable } from './updatable';
import { PlayerAccountService } from '../player-account.service';
import { PlayerAccount } from '../player-data';
import { firstValueFrom, take } from 'rxjs';

export class World implements Updatable {
  public scene!: THREE.Object3D;
  public characters: Character[] = [];

  public playerCharacter: Character | undefined;
  private playerObjectId!: string;

  constructor(
    private playerAccountService: PlayerAccountService,
  ) { }

  public async initialize(playerObjectId: string): Promise<void> {
    this.playerObjectId = playerObjectId;
    const loader = new GLTFLoader();
    const gltf = await loader.loadAsync('public/mesh/world.glb');
    this.scene = gltf.scene;
    const animations = gltf.animations;

    const playerAccounts = await firstValueFrom(this.playerAccountService.playerAccounts$.pipe(take(1)));

    this.scene.traverse((object) => {
      if (object.name && object.name.includes('Character')) {
        const account = playerAccounts.find(acc => acc.objectId === object.name);

        const character = new Character(object, this.scene, animations, account ?? { objectId: object.name, username: object.name, color: '#FFFFFF', password: '' });
        character.position.copy(object.position);
        this.characters.push(character);

        if (object.name === this.playerObjectId) {
          this.playerCharacter = character;
        }
      }
    });

    if (this.characters.length >= 2) {
      this.characters[1].shiftBodyUVs();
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
