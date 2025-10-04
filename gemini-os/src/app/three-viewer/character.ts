import * as THREE from 'three';
import { Updatable } from './updatable';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';


export class Character implements Updatable {
  private targetPosition: THREE.Vector3 | null = null;
  private speed = 15;

  constructor(private model: THREE.Object3D) {}

  public static async load(scene: THREE.Scene): Promise<Character> {
    const loader = new GLTFLoader();
    const gltf = await loader.loadAsync('public/mesh/character.glb');
    const character = new Character(gltf.scene);
    return character;
  }

  public get position(): THREE.Vector3 {
    return this.model.position;
  }

  public setTargetPosition(position: THREE.Vector3) {
    this.targetPosition = position;
  }

  update(timeStep: number) {
    if (this.targetPosition) {
      const direction = new THREE.Vector3().subVectors(this.targetPosition, this.model.position);
      if (direction.length() > 1.5 * this.speed * timeStep) {
        direction.normalize();
        this.model.position.add(direction.multiplyScalar(this.speed * timeStep));
        this.model.lookAt(this.targetPosition);
      } else {
        this.targetPosition = null;
      }
    }
  }
}
