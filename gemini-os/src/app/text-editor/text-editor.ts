import { Component, Input, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Window } from '../window-manager';
import { ProgramStateManager } from '../program-state';

@Component({
  selector: 'app-text-editor',
  imports: [FormsModule],
  templateUrl: './text-editor.html',
  styleUrl: './text-editor.scss'
})
export class TextEditor implements OnInit {
  @Input() window!: Window;
  private programStateManager = inject(ProgramStateManager);
  content: string = '';

  ngOnInit(): void {
    this.content = this.programStateManager.loadState(this.window.programId) || '';
  }

  onContentChange(value: string) {
    this.content = value;
    this.programStateManager.saveState(this.window.programId, this.content);
  }
}
