import { Component, ViewChild, ElementRef, AfterViewInit, Input } from '@angular/core';
import { Window } from '../window-manager';
import { Game } from './game';

@Component({
  selector: 'app-three-viewer',
  templateUrl: './three-viewer.html',
  styleUrls: ['./three-viewer.scss']
})
export class ThreeViewerComponent implements AfterViewInit {
  @ViewChild('rendererContainer') rendererContainer!: ElementRef;
  @Input() window!: Window;

  private game!: Game;

  constructor() { }

  ngAfterViewInit(): void {
    this.game = new Game(this.rendererContainer.nativeElement);
  }
}
