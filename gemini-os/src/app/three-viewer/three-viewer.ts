import { Component, ViewChild, ElementRef, AfterViewInit, Input, inject } from '@angular/core';
import { Window } from '../window-manager';
import { Game } from './game';
import { ChatboxComponent } from './chatbox';
import { ChatManager } from '../chat-manager';
import { createRaycaster } from './three/raycaster';
import { LoginScreenComponent } from '../login-screen/login-screen';
import { PlayerAccount } from '../player-data';
import { PlayerAccountService } from '../player-account.service';
import { World } from './world';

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
  @ViewChild(ChatboxComponent) chatboxComponent!: ChatboxComponent;
  @Input() window!: Window;

  game!: Game;
  isLoggedIn: boolean = false;
  loggedInPlayer: PlayerAccount | undefined;
  private allPlayerAccounts: PlayerAccount[] = [];

  private chatManager = inject(ChatManager);
  private playerAccountService = inject(PlayerAccountService);

  constructor() {
    this.playerAccountService.playerAccounts$.subscribe(accounts => {
      this.allPlayerAccounts = accounts;
    });
  }

  ngAfterViewInit(): void {
    // Game is initialized after successful login
  }

  onLoggedIn(player: PlayerAccount) {
    this.isLoggedIn = true;
    this.loggedInPlayer = player;
    // Delay game initialization to ensure rendererContainer is available in the DOM
    setTimeout(() => {
      const world = new World(this.playerAccountService);
      this.game = new Game(this.rendererContainer.nativeElement, this.loggedInPlayer!.objectId, this.playerAccountService);
    });
  }

  onCanvasClick(event: MouseEvent) {
    if (!this.game || !this.game.playerCharacter) return;

    const intersects = createRaycaster(this.game.camera.camera, this.game.scene, event, this.game.renderer);
    console.log('Raycaster intersects:', intersects);

    if (intersects.length > 0) {
      const intersection = intersects[0];
      console.log('Closest intersection:', intersection.object);

      const character = intersection.object.userData['character'];
      if (character && character !== this.game.playerCharacter) {
        console.log('Clicked on character:', character.playerAccount.username);
        this.chatboxComponent.startDialog(character.playerAccount);
        return;
      }

      if (intersection.object.name.includes('Ground')) {
        this.game.playerCharacter?.setTargetPosition(intersection.point);
      }
    }
  }
}
