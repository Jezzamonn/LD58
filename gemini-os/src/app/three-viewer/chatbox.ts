import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnDestroy, inject, Input } from '@angular/core';
import { ChatManager, ChatMessage } from '../chat-manager';
import { Subscription } from 'rxjs';
import { CommonModule } from '@angular/common';
import { PlayerAccount, DialogChoice, DialogAction } from '../player-data';
import { PlayerAccountService } from '../player-account.service';

@Component({
  selector: 'app-chatbox',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './chatbox.html',
  styleUrl: './chatbox.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChatboxComponent implements OnDestroy {
  @Input() loggedInPlayer: PlayerAccount | undefined;

  messages: ChatMessage[] = [];
  isOpen = false;
  copiedMessage: ChatMessage | null = null;
  responseOptions: DialogChoice[] = [];
  showResponseOptions: boolean = false;

  activeCharacter: PlayerAccount | null = null;
  errorMessage: string = '';

  private chatManager = inject(ChatManager);
  private cdr = inject(ChangeDetectorRef);
  private playerAccountService = inject(PlayerAccountService);
  private subscriptions = new Subscription();

  constructor() {
    this.subscriptions.add(
      this.chatManager.messages$.subscribe(message => {
        this.messages.push(message);
        if (this.messages.length > 7) {
          this.messages.shift();
        }
        this.isOpen = true;
        this.cdr.markForCheck();
      })
    );

    this.subscriptions.add(
      this.playerAccountService.playerAccounts$.subscribe(accounts => {
        if (this.activeCharacter) {
          this.activeCharacter = accounts.find(a => a.objectId === this.activeCharacter?.objectId) || null;
        }
      })
    );
  }

  ngOnDestroy() {
    this.subscriptions.unsubscribe();
  }

  copyMessage(message: ChatMessage) {
    const text = `${message.username}: ${message.message}`;
    navigator.clipboard.writeText(text).then(() => {
      this.copiedMessage = message;
      this.cdr.markForCheck();
      setTimeout(() => {
        this.copiedMessage = null;
        this.cdr.markForCheck();
      }, 2000);
    });
  }

  startDialog(character: PlayerAccount) {
    this.activeCharacter = character;
    if (character.dialogTree && character.dialogTree['start']) {
      this.processSequence(character.dialogTree['start']);
    } else {
      this.chatManager.publishMessage({
        username: character.username,
        message: 'I have nothing to say.',
        color: character.color,
      });
      this.endDialog();
    }
  }

  processSequence(sequence: DialogAction[]) {
    if (!this.activeCharacter) {
      this.endDialog();
      return;
    }

    const action = sequence[0];
    if (!action) {
      this.endDialog();
      return;
    }

    const restOfSequence = sequence.slice(1);

    switch (action.type) {
      case 'npcText':
        setTimeout(() => {
          if (!this.activeCharacter) return;
          this.chatManager.publishMessage({
            username: this.activeCharacter.username,
            message: action.text,
            color: this.activeCharacter.color,
          });
          if (restOfSequence.length > 0) {
            this.processSequence(restOfSequence);
          } else {
            this.endDialog();
          }
        }, action.delay || 0);
        break;

      case 'playerChoice':
        console.log('unlockedOptions', this.activeCharacter?.unlockedOptions);
        this.responseOptions = action.choices.filter(choice => {
          const character = this.playerAccountService.getAccount(this.activeCharacter?.objectId || '');
          return !choice.locked || (character?.unlockedOptions && character.unlockedOptions[choice.id]);
        });
        console.log('responseOptions', this.responseOptions);
        this.showResponseOptions = true;
        this.cdr.markForCheck();
        break;

      case 'unlock':
        console.log('unlocking', action.unlocks);
        for (const unlock of action.unlocks) {
          const [playerId, optionId] = unlock.split('.');
          this.playerAccountService.unlockOption(playerId, optionId);
        }
        if (restOfSequence.length > 0) {
          this.processSequence(restOfSequence);
        } else {
          this.endDialog();
        }
        break;
    }
  }

  selectResponse(choice: DialogChoice) {
    const character = this.playerAccountService.getAccount(this.activeCharacter?.objectId || '');
    if (choice.locked && (!character?.unlockedOptions || !character.unlockedOptions[choice.id])) {
      this.errorMessage = 'This option is locked.';
      return;
    }

    this.chatManager.publishMessage({
      username: this.loggedInPlayer?.username || 'Player',
      message: choice.text,
      color: this.loggedInPlayer?.color || '#FFFFFF',
    });

    this.responseOptions = [];
    this.showResponseOptions = false;

    if (choice.nextNodeId && this.activeCharacter?.dialogTree) {
      const nextSequence = this.activeCharacter.dialogTree[choice.nextNodeId];
      if (nextSequence) {
        this.processSequence(nextSequence);
      } else {
        this.endDialog();
      }
    } else {
      this.endDialog();
    }
    this.cdr.markForCheck();
  }

  endDialog() {
    this.activeCharacter = null;
    this.responseOptions = [];
    this.showResponseOptions = false;
    this.cdr.markForCheck();
  }
}
