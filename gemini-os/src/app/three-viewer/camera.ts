import * as THREE from 'three';
import { Updatable } from './updatable';

function lerp(a: number, b: number, t: number): number {
  return a * (1 - t) + b * t;
}

export class Camera implements Updatable {
  private curPos!: THREE.Vector3;
  public target: () => THREE.Vector3 = () => new THREE.Vector3(0, 0, 0);
  private offset: THREE.Vector3 = new THREE.Vector3(0, 50, 50);

  private constructor(private threeCamera: THREE.PerspectiveCamera) {}

  public static create(width: number, height: number): Camera {
    const threeCamera = new THREE.PerspectiveCamera(50, width / height, 0.1, 1000);
    const camera = new Camera(threeCamera);
    threeCamera.rotation.x = -0.75;
    return camera;
  }

  public get camera(): THREE.PerspectiveCamera {
    return this.threeCamera;
  }

  update(dt: number) {
    if (!this.target) {
        return;
    }
    const targetPos = this.target().clone().add(this.offset);
    if (!this.curPos) {
        this.curPos = targetPos;
        return;
    }

    const updateSmoothness = 1 - Math.exp(-3 * dt);
    this.curPos.x = lerp(this.curPos.x, targetPos.x, updateSmoothness);
    this.curPos.y = lerp(this.curPos.y, targetPos.y, updateSmoothness);
    this.curPos.z = lerp(this.curPos.z, targetPos.z, updateSmoothness);

    this.threeCamera.position.set(this.curPos.x, this.curPos.y, this.curPos.z);
  }
}
