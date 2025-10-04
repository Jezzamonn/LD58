import { Component, Input, ViewChild, OnInit, inject } from '@angular/core';
import { Window, WindowManager } from '../window-manager';
import { WindowHost } from '../window-host';
import { DragDropModule } from '@angular/cdk/drag-drop';

@Component({
  selector: 'app-window',
  imports: [WindowHost, DragDropModule],
  templateUrl: './window.html',
  styleUrl: './window.scss'
})
export class WindowComponent implements OnInit {
  @Input() window!: Window;
  @ViewChild(WindowHost, { static: true }) windowHost!: WindowHost;
  private windowManager = inject(WindowManager);

  ngOnInit() {
    this.loadComponent();
  }

  loadComponent() {
    const viewContainerRef = this.windowHost.viewContainerRef;
    viewContainerRef.clear();

    const componentRef = viewContainerRef.createComponent(this.window.content);
  }

  closeWindow() {
    this.windowManager.closeWindow(this.window.id);
  }
}
