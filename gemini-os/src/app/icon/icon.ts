import { Component, Input, inject } from '@angular/core';
import { WindowManager } from '../window-manager';
import { PROGRAMS } from '../programs';

@Component({
  selector: 'app-icon',
  imports: [],
  templateUrl: './icon.html',
  styleUrl: './icon.scss'
})
export class Icon {
  @Input() programId!: string;
  private windowManager = inject(WindowManager);
  programName = ''
  iconUrl = ''

  ngOnInit() {
    const program = PROGRAMS.find(p => p.programId === this.programId);
    if (program) {
      this.programName = program.name;
      this.iconUrl = `public/icons/${this.programId}.svg`;
    }
  }

  openWindow() {
    this.windowManager.openOrFocusWindow(this.programId);
  }
}
