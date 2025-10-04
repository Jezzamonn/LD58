import { Component, inject } from '@angular/core';
import { WindowManager } from '../window-manager';
import { Test } from '../test/test';

@Component({
  selector: 'app-icon',
  imports: [],
  templateUrl: './icon.html',
  styleUrl: './icon.scss'
})
export class Icon {
  private windowManager = inject(WindowManager);

  openWindow() {
    this.windowManager.openWindow('Test Window', Test);
  }
}
