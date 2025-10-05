import { Component, inject } from '@angular/core';
import { WindowManager, Window } from '../window-manager';
import { Observable } from 'rxjs';
import { CommonModule } from '@angular/common';
import { WindowComponent } from '../window/window';
import { Icon } from '../icon/icon';
import { InventoryComponent } from '../inventory/inventory';

@Component({
  selector: 'app-desktop',
  imports: [CommonModule, WindowComponent, Icon, InventoryComponent],
  templateUrl: './desktop.html',
  styleUrl: './desktop.scss'
})
export class Desktop {
  private windowManager = inject(WindowManager);
  windows$: Observable<Window[]> = this.windowManager.getWindows();
}
