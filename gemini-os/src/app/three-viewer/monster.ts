import * as THREE from 'three';
import { Updatable } from './updatable';

export class Monster implements Updatable {
  private speed = 5;
  private raycaster = new THREE.Raycaster();

  private mixer: THREE.AnimationMixer;
  private idleAction: THREE.AnimationAction;
  private currentAction: THREE.AnimationAction;

  constructor(public model: THREE.Object3D, private scene: THREE.Object3D, private animations: THREE.AnimationClip[]) {
    this.model.traverse((node) => {
      node.userData['monster'] = this;
    });

    this.mixer = new THREE.AnimationMixer(this.model);
    const idleClip = THREE.AnimationClip.findByName(this.animations, 'Idle');
    if (!idleClip) throw new Error("Animation 'Idle' not found!");
    this.idleAction = this.mixer.clipAction(idleClip);
    this.currentAction = this.idleAction;
    this.currentAction.play();
  }

  public get position(): THREE.Vector3 {
    return this.model.position;
  }

  update(timeStep: number) {
    this.mixer.update(timeStep);
  }
}
