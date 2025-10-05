import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { Character } from './character';
import { Updatable } from './updatable';

export class World implements Updatable {
  public scene!: THREE.Object3D;
  public characters: Character[] = [];

  public playerCharacter: Character | undefined;

  public static async load(playerObjectId: string): Promise<World> {
    const loader = new GLTFLoader();
    const gltf = await loader.loadAsync('public/mesh/world.glb');
    return new World(gltf.scene, gltf.animations, playerObjectId);
  }

  private constructor(
    scene: THREE.Object3D,
    private animations: THREE.AnimationClip[],
    private playerObjectId: string,
  ) {
    this.scene = scene;

    scene.traverse((object) => {
      if (object.name && object.name.includes('Character')) {
        const character = new Character(object, this.scene, this.animations);
        character.position.copy(object.position);
        this.characters.push(character);

        if (object.name === this.playerObjectId) {
          this.playerCharacter = character;
        }
      }
    });

    console.log(`Found ${this.characters.length} characters.`);

    if (this.characters.length >= 2) {
      console.log(`Shifting UVs for second character: ${this.characters[1].model.name}`);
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
