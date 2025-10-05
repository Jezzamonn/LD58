import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { PROGRAMS, Program } from './programs';
import { ProgramStateManager } from './program-state';

export interface Window {
  id: number;
  programId: string;
  title: string;
  zIndex: number;
  top: number;
  left: number;
  width: number;
  height: number;
  closed: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class WindowManager {
  private windows: Window[] = [];
  private windows$ = new BehaviorSubject<Window[]>(this.windows);
  private zIndexCounter = 0;
  private programStateManager = inject(ProgramStateManager);

  constructor() {}

  getWindows(): Observable<Window[]> {
    return this.windows$.asObservable();
  }

  openOrFocusWindow(programId: string) {
    const existingWindow = this.windows.find(w => w.programId === programId);
    if (existingWindow) {
      existingWindow.closed = false;
      this.bringToFront(existingWindow.id);
    } else {
      const program = PROGRAMS.find(p => p.programId === programId);
      if (program) {
        this.openWindow(program);
      }
    }
  }

  openWindow(program: Program) {
    const maxWidth = window.innerWidth * 0.9;
    const maxHeight = window.innerHeight * 0.9;

    const width = Math.min(program?.defaultWidth || maxWidth, maxWidth);
    const height = Math.min(program?.defaultHeight || maxHeight, maxHeight);

    let top = window.innerHeight / 2 - height / 2;
    let left = window.innerWidth / 2 - width / 2;
    const newWindow: Window = {
      id: Date.now(),
      programId: program.programId,
      title: program.name,
      zIndex: this.zIndexCounter++,
      top,
      left,
      width,
      height,
      closed: false
    };
    this.windows.push(newWindow);
    this.windows$.next(this.windows);
  }



  closeWindow(id: number) {
    const window = this.windows.find(w => w.id === id);
    if (window) {
      this.windows = this.windows.filter(w => w.id !== id);
      this.windows$.next(this.windows);
    }
  }

  bringToFront(id: number) {
    const window = this.windows.find(w => w.id === id);
    if (window) {
      window.zIndex = this.zIndexCounter++;
      this.windows$.next(this.windows);
    }
  }


}
