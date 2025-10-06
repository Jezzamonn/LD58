import * as THREE from 'three';
import { Monster } from './monster';

export interface Actor {
  position: THREE.Vector3;
  model: THREE.Object3D;
  speed: number;
  isDead: boolean;
  isDying: boolean;
  target: THREE.Vector3 | Monster | null;
  targetAction: (() => void) | null;
  lastActionTime: number;
  minActionDuration: number;
  switchToAction(actionName: 'idle' | 'walk' | 'action' | 'die', loop?: boolean): void;
  mixer: THREE.AnimationMixer;
}

export class TargetingAndActionHelper {
  constructor(private actor: Actor) { }

  update(timeStep: number) {
    if (this.actor.isDead) {
      this.actor.mixer.update(timeStep);
      return;
    }

    if (this.actor.target) {
      let targetPosition: THREE.Vector3;
      let attackRange = 5; // Default attack range

      if (this.actor.target instanceof Monster) {
        targetPosition = this.actor.target.position;
        // If the monster is dead or dying, clear the target
        if (this.actor.target.isDead || this.actor.target.isDying) {
          this.actor.target = null;
          this.actor.targetAction = null;
          this.actor.switchToAction('idle');
          return;
        }
      } else {
        targetPosition = this.actor.target;
        attackRange = 1; // Closer range for non-monster targets
      }

      const distance = this.actor.position.distanceTo(targetPosition);

      // Determine if we should be in the action state
      const shouldBeInActionState = distance <= attackRange;

      // Determine if we are currently in the action state
      const inActionState = this.actor.currentAction === this.actor.actionAction;
      const timeSinceLastAction = (Date.now() / 1000) - this.actor.lastActionTime;

      // If we are in action state and haven't met the minimum duration, stay in action state
      if (inActionState && timeSinceLastAction < this.actor.minActionDuration) {
        // Stay in action state
        this.actor.switchToAction('action');
        this.actor.model.lookAt(targetPosition);
        if (this.actor.targetAction) {
          this.actor.targetAction();
        }
      } else if (shouldBeInActionState) {
        // Transition to action state or continue action state if min duration met
        if (!inActionState) {
          this.actor.lastActionTime = Date.now() / 1000; // Record time when entering action state
        }
        if (this.actor.target instanceof Monster) {
          this.actor.switchToAction('action');
        } else {
          this.actor.switchToAction('idle'); // For non-monster targets, just idle
        }
        this.actor.model.lookAt(targetPosition);
        if (this.actor.targetAction) {
          this.actor.targetAction();
        }
      } else {
        // Not in action range and not forced to stay in action state, so walk
        this.actor.switchToAction('walk');
        const direction = new THREE.Vector3().subVectors(targetPosition, this.actor.model.position);
        direction.normalize();
        this.actor.model.position.add(direction.multiplyScalar(this.actor.speed * timeStep));
        this.actor.model.lookAt(targetPosition);
      }
    } else {
      this.actor.switchToAction('idle');
    }

    this.actor.mixer.update(timeStep);
  }
}
