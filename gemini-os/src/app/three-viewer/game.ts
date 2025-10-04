import * as THREE from 'three';
import { createPlane } from './three/plane';
import { createRaycaster } from './three/raycaster';
import { Updatable } from './updatable';
import { Character } from './character';
import { Camera } from './camera';
import { World } from './world';

export class Game {
  private scene!: THREE.Scene;
  private camera!: Camera;
  private renderer!: THREE.WebGLRenderer;
  private updatables: Updatable[] = [];
  private world!: World;

  private simulatedTimeMs!: number;
  private readonly TIME_STEP = 1 / 60;

  constructor(private container: HTMLElement) {
    this.init();
  }

  private async init(): Promise<void> {
    const { width, height } = this.container.getBoundingClientRect();

    this.scene = new THREE.Scene();
    (window as any).scene = this.scene;
    console.log(this.scene);
    this.scene.background = new THREE.Color(0x87ceeb);

    this.renderer =  new THREE.WebGLRenderer();
    this.renderer.setSize(width, height);

    this.container.appendChild(this.renderer.domElement);

    this.world = await World.load();
    this.scene.add(this.world.scene);
    this.updatables.push(this.world);

    this.camera = Camera.create(width, height);
    this.updatables.push(this.camera);

    this.camera.target = () => {
      return this.world.playerCharacter ? this.world.playerCharacter.position : new THREE.Vector3(0, 0, 0);
    }

    const ambientLight = new THREE.AmbientLight(0xffffff, 1);
    this.scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 2);
    directionalLight.position.set(5, 10, 7.5);
    this.scene.add(directionalLight);

    this.renderer.domElement.addEventListener('click', this.onCanvasClick);
    this.doAnimationLoop();

    const resizeObserver = new ResizeObserver(entries => {
      for (let entry of entries) {
        const { width, height } = entry.contentRect;
        this.renderer.setSize(width, height);
        this.camera.camera.aspect = width / height;
        this.camera.camera.updateProjectionMatrix();
      }
    });

    resizeObserver.observe(this.container);
  }

  private onCanvasClick = (event: MouseEvent) => {
    const intersects = createRaycaster(this.camera.camera, this.scene, event, this.renderer);
    if (intersects.length > 0) {
      const intersection = intersects[0];
      if (intersection.object.name.includes('Ground')) {
        this.world.playerCharacter?.setTargetPosition(intersection.point);
      }
    }
  }

  private doAnimationLoop = () => {
    if (this.simulatedTimeMs == undefined) {
        this.simulatedTimeMs = Date.now();
    }

    let curTime = Date.now();
    let updateCount = 0;
    while (this.simulatedTimeMs < curTime) {
        this.update(this.TIME_STEP);

        this.simulatedTimeMs += 1000 * this.TIME_STEP;

        updateCount++;
        if (updateCount > 10) {
            this.simulatedTimeMs = curTime;
            break;
        }
    }

    this.renderer.render(this.scene, this.camera.camera);

    requestAnimationFrame(this.doAnimationLoop);
  }

  private update = (timeStep: number) => {
    for (const updatable of this.updatables) {
      updatable.update(timeStep);
    }
  }
}
