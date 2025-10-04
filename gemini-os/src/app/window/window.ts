import { Component, Input, ViewChild, OnInit, inject, HostListener, HostBinding, NgZone } from '@angular/core';
import { Window, WindowManager } from '../window-manager';
import { WindowHost } from '../window-host';
import { DragDropModule } from '@angular/cdk/drag-drop';
import { PROGRAMS } from '../programs';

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
  private zone = inject(NgZone);

  private isResizing = false;
  private resizeStartX = 0;
  private resizeStartY = 0;
  private startWidth = 0;
  private startHeight = 0;

  ngOnInit() {
    this.loadComponent();
  }

  loadComponent() {
    const program = PROGRAMS.find(p => p.programId === this.window.programId);
    if (!program) {
      return;
    }

    const viewContainerRef = this.windowHost.viewContainerRef;
    viewContainerRef.clear();

    const componentRef = viewContainerRef.createComponent<any>(program.component);
    componentRef.instance.window = this.window;
  }

  closeWindow() {
    this.windowManager.closeWindow(this.window.id);
  }

  bringToFront() {
    this.windowManager.bringToFront(this.window.id);
  }

  onResizeMousedown(event: MouseEvent) {
    this.isResizing = true;
    this.resizeStartX = event.clientX;
    this.resizeStartY = event.clientY;
    this.startWidth = this.window.width;
    this.startHeight = this.window.height;
    event.preventDefault();
  }

  @HostListener('document:mousemove', ['$event'])
  onMouseMove(event: MouseEvent) {
    if (!this.isResizing) {
      return;
    }

    this.zone.run(() => {
      const dx = event.clientX - this.resizeStartX;
      const dy = event.clientY - this.resizeStartY;
  
      this.window.width = this.startWidth + dx;
      this.window.height = this.startHeight + dy;
    });
  }

  @HostListener('document:mouseup')
  onMouseUp() {
    this.isResizing = false;
  }
}
