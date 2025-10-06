import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class TacticService {
  private knownTacticsSubject = new BehaviorSubject<Set<string>>(new Set<string>());
  public knownTactics$: Observable<Set<string>> = this.knownTacticsSubject.asObservable();

  constructor() {
    // Load known tactics from local storage or initial state if needed
    const storedTactics = localStorage.getItem('knownTactics');
    if (storedTactics) {
      this.knownTacticsSubject.next(new Set<string>(JSON.parse(storedTactics)));
    }
  }

  addTactic(tacticId: string): void {
    const currentTactics = this.knownTacticsSubject.getValue();
    if (!currentTactics.has(tacticId)) {
      currentTactics.add(tacticId);
      this.knownTacticsSubject.next(currentTactics);
      this.saveTactics();
      console.log(`Tactic "${tacticId}" added.`);
    }
  }

  isTacticKnown(tacticId: string): boolean {
    return this.knownTacticsSubject.getValue().has(tacticId);
  }

  private saveTactics(): void {
    localStorage.setItem('knownTactics', JSON.stringify(Array.from(this.knownTacticsSubject.getValue())));
  }

  // Optional: Method to clear all tactics (e.g., for new game)
  clearTactics(): void {
    this.knownTacticsSubject.next(new Set<string>());
    this.saveTactics();
    console.log('All tactics cleared.');
  }
}
