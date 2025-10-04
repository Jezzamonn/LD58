import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { PROGRAMS } from './programs';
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
        this.openWindow(program.programId, program.name);
      }
    }
  }

  openWindow(programId: string, title: string) {
    let top = window.innerHeight / 2 - 150; // 300 is window height
    let left = window.innerWidth / 2 - 200; // 400 is window width
    const newWindow: Window = {
      id: Date.now(),
      programId,
      title,
      zIndex: this.zIndexCounter++,
      top,
      left,
      width: 400,
      height: 300,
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
