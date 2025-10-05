import * as THREE from 'three';
import { createRaycaster } from './three/raycaster';
import { Updatable } from './updatable';
import { Character } from './character';
import { Camera } from './camera';
import { World } from './world';
import { CSS2DRenderer } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { PlayerAccountService } from '../player-account.service';
import { PlayerAccount } from '../player-data';
import { Monster } from './monster';
import { PlayerCharacterController } from './player-character-controller';
import { NpcCharacterController } from './npc-character-controller';

export class Game {
  public scene!: THREE.Scene;
  public camera!: Camera;
  private renderer: THREE.WebGLRenderer | undefined;
  private labelRenderer: CSS2DRenderer | undefined;
  private updatables: Updatable[] = [];
  private world!: World;
  public showMessage: ((message: string) => void) | undefined;
  private playerCharacterController: PlayerCharacterController | undefined;

  private simulatedTimeMs!: number;
  private readonly TIME_STEP = 1 / 60;
  private container: HTMLElement | undefined;
  private resizeObserver: ResizeObserver | undefined;

  constructor(private playerAccountService: PlayerAccountService) { }

  public async initialize(playerObjectId?: string): Promise<void> {
    this.world = new World(this.playerAccountService);
    this.scene = new THREE.Scene();
    (window as any).scene = this.scene;
    this.scene.background = new THREE.Color(0x507339);

    await this.world.initialize(playerObjectId);
    this.scene.add(this.world.scene);
    this.updatables.push(this.world);

    this.camera = Camera.create(1, 1); // dummy values
    this.updatables.push(this.camera);

    this.camera.target = () => {
      return this.world.playerCharacter ? this.world.playerCharacter.position : new THREE.Vector3(0, 0, 0);
    }

    const ambientLight = new THREE.AmbientLight(0xffffff, 1);
    this.scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 2);
    directionalLight.position.set(5, 10, 7.5);
    this.scene.add(directionalLight);

    this.runUpdateLoop();
  }

  public login(player: PlayerAccount) {
    this.world.setPlayer(player);
    if (this.world.playerCharacter) {
      this.playerCharacterController = new PlayerCharacterController(this.world.playerCharacter, this.world, this.playerAccountService);
      if (this.renderer && this.camera && this.scene) {
        this.playerCharacterController.setRenderDependencies(this.camera.camera, this.scene, this.renderer);
      }
      this.playerCharacterController.showMessage = this.showMessage;
    }
  }

  public logout() {
    this.world.removePlayer();
    this.playerCharacterController = undefined;
  }

  public setContainer(container: HTMLElement) {
    this.container = container;
    const { width, height } = this.container.getBoundingClientRect();

    this.renderer = new THREE.WebGLRenderer();
    this.renderer.setSize(width / 2, height / 2);
    this.renderer.domElement.classList.add('three-canvas');
    this.container.appendChild(this.renderer.domElement);

    this.labelRenderer = new CSS2DRenderer();
    this.labelRenderer.setSize(width, height);
    this.labelRenderer.domElement.style.position = 'absolute';
    this.labelRenderer.domElement.style.top = '0px';
    this.labelRenderer.domElement.style.pointerEvents = 'none';
    this.container.appendChild(this.labelRenderer.domElement);

    this.camera.camera.aspect = width / height;
    this.camera.camera.updateProjectionMatrix();

    this.resizeObserver = new ResizeObserver(entries => {
      for (let entry of entries) {
        const { width, height } = entry.contentRect;
        if (this.renderer && this.labelRenderer) {
          this.renderer.setSize(width / 2, height / 2);
          this.labelRenderer.setSize(width, height);
          this.camera.camera.aspect = width / height;
          this.camera.camera.updateProjectionMatrix();
        }
      }
    });
    this.resizeObserver.observe(this.container);

    if (this.playerCharacterController && this.renderer && this.camera && this.scene) {
      this.playerCharacterController.setRenderDependencies(this.camera.camera, this.scene, this.renderer);
    }
  }

  public unsetContainer() {
    if (this.renderer) {
      this.renderer.domElement.remove();
      this.renderer = undefined;
    }
    if (this.labelRenderer) {
      this.labelRenderer.domElement.remove();
      this.labelRenderer = undefined;
    }
    if (this.resizeObserver && this.container) {
      this.resizeObserver.unobserve(this.container);
    }
    this.container = undefined;
  }

  public get playerCharacter(): Character | undefined {
    return this.world.playerCharacter;
  }

  public onCanvasClick(event: MouseEvent): PlayerAccount | undefined {
    if (this.playerCharacterController) {
      return this.playerCharacterController.onCanvasClick(event);
    }
    return undefined;
  }

  private runUpdateLoop = () => {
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
    requestAnimationFrame(this.runUpdateLoop);
  }

  public render() {
    if (this.renderer && this.labelRenderer) {
      this.renderer.render(this.scene, this.camera.camera);
      this.labelRenderer.render(this.scene, this.camera.camera);
    }
  }

  private update = (timeStep: number) => {
    for (const updatable of this.updatables) {
      updatable.update(timeStep);
    }

    for (let i = this.world.monsters.length - 1; i >= 0; i--) {
      const monster = this.world.monsters[i];
      if (monster.isDead) {
        this.world.scene.remove(monster.model);
        this.world.monsters.splice(i, 1);
      }
    }
  }
}
