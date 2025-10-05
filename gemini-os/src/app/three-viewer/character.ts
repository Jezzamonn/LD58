import * as THREE from 'three';
import { Updatable } from './updatable';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { PlayerAccount } from '../player-data';
import { CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';


export class Character implements Updatable {
  private targetPosition: THREE.Vector3 | null = null;
  private speed = 15;
  private raycaster = new THREE.Raycaster();

  private mixer: THREE.AnimationMixer;
  private idleAction: THREE.AnimationAction;
  private walkAction: THREE.AnimationAction;
  private actionAction: THREE.AnimationAction;
  private currentAction: THREE.AnimationAction;
  public usernameLabel!: CSS2DObject;

  constructor(public model: THREE.Object3D, private scene: THREE.Object3D, private animations: THREE.AnimationClip[], public playerAccount: PlayerAccount) {
    this.model.traverse((node) => {
      node.userData['character'] = this;
    });

    const hairObjects: THREE.Object3D[] = [];
    this.model.traverse((node) => {
      if (node.name.includes('Hair')) {
        hairObjects.push(node);
      }
    });

    if (hairObjects.length > 1) {
      const hairToKeep = hairObjects[Math.floor(Math.random() * hairObjects.length)];
      for (const hair of hairObjects) {
        if (hair !== hairToKeep) {
          hair.parent?.remove(hair);
        }
      }
    }

    const labelDiv = document.createElement('div');
    labelDiv.className = 'username-label';
    labelDiv.textContent = this.playerAccount.username;
    labelDiv.style.color = this.playerAccount.color;

    this.usernameLabel = new CSS2DObject(labelDiv);
    this.usernameLabel.position.set(0, 7, 0);
    this.model.add(this.usernameLabel);

    this.model.traverse((node) => {
      if ((node as THREE.Mesh).isMesh && node.name.includes('Body')) {
        const mesh = node as THREE.Mesh;
        mesh.geometry = mesh.geometry.clone();
        mesh.material = Array.isArray(mesh.material)
          ? mesh.material.map((m) => m.clone())
          : (mesh.material as THREE.Material).clone();
        const uv = mesh.geometry.attributes['uv'] as THREE.BufferAttribute;
        if (uv) {
          const newUv = uv.clone();
          for (let i = 0; i < newUv.array.length; i += 2) {
            newUv.array[i] += this.playerAccount.uvShift.x;
            newUv.array[i + 1] += this.playerAccount.uvShift.y;
          }
          mesh.geometry.setAttribute('uv', newUv);
          newUv.needsUpdate = true;
        }
      }
    });

    this.mixer = new THREE.AnimationMixer(this.model);

    const idleClip = THREE.AnimationClip.findByName(this.animations, 'Idle');
    if (!idleClip) throw new Error("Animation 'Idle' not found!");
    this.idleAction = this.mixer.clipAction(idleClip);

    const walkClip = THREE.AnimationClip.findByName(this.animations, 'Walk');
    if (!walkClip) throw new Error("Animation 'Walk' not found!");
    this.walkAction = this.mixer.clipAction(walkClip);

    const actionClip = THREE.AnimationClip.findByName(this.animations, 'Action');
    if (!actionClip) throw new Error("Animation 'Action' not found!");
    this.actionAction = this.mixer.clipAction(actionClip);

    this.currentAction = this.idleAction;
    this.currentAction.play();
  }

  public get position(): THREE.Vector3 {
    return this.model.position;
  }

  public setTargetPosition(position: THREE.Vector3) {
    this.targetPosition = position;
  }

  private switchToAction(action: THREE.AnimationAction) {
    if (this.currentAction !== action) {
      this.currentAction.fadeOut(0.2);
      action.reset().fadeIn(0.2).play();
      this.currentAction = action;
    }
  }

  update(timeStep: number) {
    if (this.targetPosition) {
      this.switchToAction(this.walkAction);
      const direction = new THREE.Vector3().subVectors(this.targetPosition, this.model.position);
      if (direction.length() > 1.5 * this.speed * timeStep) {
        direction.normalize();
        this.model.position.add(direction.multiplyScalar(this.speed * timeStep));
        this.model.lookAt(this.targetPosition);
      } else {
        this.targetPosition = null;
      }
    } else {
        this.switchToAction(this.idleAction);
    }

    this.raycaster.set(new THREE.Vector3(this.model.position.x, 10, this.model.position.z), new THREE.Vector3(0, -1, 0));
    const intersects = this.raycaster.intersectObjects(this.scene.children, true);
    const groundIntersection = intersects.find((intersect) => intersect.object.name.includes('Ground'));
    if (groundIntersection) {
      this.model.position.y = groundIntersection.point.y;
    }

    this.mixer.update(timeStep);
  }
}
