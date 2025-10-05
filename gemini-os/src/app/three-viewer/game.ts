import * as THREE from 'three';
import { createPlane } from './three/plane';
import { createRaycaster } from './three/raycaster';
import { Updatable } from './updatable';
import { Character } from './character';
import { Camera } from './camera';
import { World } from './world';
import { CSS2DRenderer, CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';

import { PlayerAccountService } from '../player-account.service';

export class Game {
  public scene!: THREE.Scene;
  public camera!: Camera;
  public renderer!: THREE.WebGLRenderer;
  public labelRenderer!: CSS2DRenderer;
  private updatables: Updatable[] = [];
  private world!: World;

  private simulatedTimeMs!: number;
  private readonly TIME_STEP = 1 / 60;

  constructor(private container: HTMLElement, private playerObjectId: string, private playerAccountService: PlayerAccountService) {
    this.init();
  }

  private async init(): Promise<void> {
    const { width, height } = this.container.getBoundingClientRect();

    this.scene = new THREE.Scene();
    (window as any).scene = this.scene;
    this.scene.background = new THREE.Color(0x507339);

    this.renderer =  new THREE.WebGLRenderer();
    this.renderer.setSize(width, height);

    this.container.appendChild(this.renderer.domElement);

    this.labelRenderer = new CSS2DRenderer();
    this.labelRenderer.setSize(width, height);
    this.labelRenderer.domElement.style.position = 'absolute';
    this.labelRenderer.domElement.style.top = '0px';
    this.labelRenderer.domElement.style.pointerEvents = 'none';
    this.container.appendChild(this.labelRenderer.domElement);

    this.world = new World(this.playerAccountService);
    await this.world.initialize(this.playerObjectId);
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

    this.doAnimationLoop();

    const resizeObserver = new ResizeObserver(entries => {
      for (let entry of entries) {
        const { width, height } = entry.contentRect;
        this.renderer.setSize(width, height);
        this.labelRenderer.setSize(width, height);
        this.camera.camera.aspect = width / height;
        this.camera.camera.updateProjectionMatrix();
      }
    });

    resizeObserver.observe(this.container);
  }


  public get playerCharacter(): Character | undefined {
    return this.world.playerCharacter;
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
    this.labelRenderer.render(this.scene, this.camera.camera);

    requestAnimationFrame(this.doAnimationLoop);
  }

  private update = (timeStep: number) => {
    for (const updatable of this.updatables) {
      updatable.update(timeStep);
    }
  }
}
