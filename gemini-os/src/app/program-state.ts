import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class ProgramStateManager {

  constructor() { }

  saveState(programId: string, data: any) {
    localStorage.setItem(programId, JSON.stringify(data));
  }

  loadState(programId: string): any {
    const savedData = localStorage.getItem(programId);
    if (savedData) {
      return JSON.parse(savedData);
    }
    return null;
  }
}
