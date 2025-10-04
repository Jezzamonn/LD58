import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export interface Window {
  id: number;
  title: string;
  content: any; // This will be used to render the component inside the window
}

@Injectable({
  providedIn: 'root'
})
export class WindowManager {
  private windows: Window[] = [];
  private windows$ = new BehaviorSubject<Window[]>(this.windows);

  getWindows(): Observable<Window[]> {
    return this.windows$.asObservable();
  }

  openWindow(title: string, content: any) {
    const newWindow: Window = {
      id: Date.now(),
      title,
      content
    };
    this.windows.push(newWindow);
    this.windows$.next(this.windows);
  }

  closeWindow(id: number) {
    this.windows = this.windows.filter(window => window.id !== id);
    this.windows$.next(this.windows);
  }
}