import { Component, ViewChild, ElementRef, AfterViewInit, Input, inject } from '@angular/core';
import { Window } from '../window-manager';
import { Game } from './game';
import { ChatboxComponent } from './chatbox';
import { ChatManager } from '../chat-manager';
import { createRaycaster } from './three/raycaster';
import { LoginScreenComponent } from '../login-screen/login-screen';
import { PlayerAccount } from '../player-data';

import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-three-viewer',
  standalone: true,
  imports: [ChatboxComponent, LoginScreenComponent, CommonModule],
  templateUrl: './three-viewer.html',
  styleUrls: ['./three-viewer.scss']
})
export class ThreeViewerComponent implements AfterViewInit {
  @ViewChild('rendererContainer') rendererContainer!: ElementRef;
  @Input() window!: Window;

  game!: Game;
  isLoggedIn: boolean = false;
  loggedInPlayer: PlayerAccount | undefined;

  private chatManager = inject(ChatManager);

  constructor() { }

  ngAfterViewInit(): void {
    // Game is initialized after successful login
  }

  onLoggedIn(player: PlayerAccount) {
    this.isLoggedIn = true;
    this.loggedInPlayer = player;
    // Delay game initialization to ensure rendererContainer is available in the DOM
    setTimeout(() => {
      this.game = new Game(this.rendererContainer.nativeElement, this.loggedInPlayer!.objectId);
    });
  }

  onCanvasClick(event: MouseEvent) {
    if (!this.game || !this.game.world) return;

    const intersects = createRaycaster(this.game.camera.camera, this.game.scene, event, this.game.renderer);
    if (intersects.length > 0) {
      const intersection = intersects[0];

      const character = intersection.object.userData['character'];
      if (character && character !== this.game.world.playerCharacter) {
        this.chatManager.publishMessage({
          username: 'NPC',
          message: 'Hello there!',
          color: '#00FF00',
        });
        return;
      }

      if (intersection.object.name.includes('Ground')) {
        this.game.world.playerCharacter?.setTargetPosition(intersection.point);
      }
    }
  }
}
