import { CharacterState } from '../models/CharacterState.js';
import { PropState } from '../models/PropState.js';
import { SetState } from '../models/SetState.js';

export class ContinuityService {
  constructor() {
    this.characterStates = new Map(); // characterId -> array of CharacterState
    this.propStates = new Map(); // propId -> array of PropState
    this.setStates = new Map(); // setId -> array of SetState
  }

  /**
   * Record the state of characters, props, and sets for a given scene.
   */
  recordState(sceneNumber, characterStatesList = [], propStatesList = [], setStatesList = []) {
    for (const charState of characterStatesList) {
      if (!this.characterStates.has(charState.characterId)) {
        this.characterStates.set(charState.characterId, []);
      }
      this.characterStates.get(charState.characterId).push(charState);
    }

    for (const propState of propStatesList) {
      if (!this.propStates.has(propState.propId)) {
        this.propStates.set(propState.propId, []);
      }
      this.propStates.get(propState.propId).push(propState);
    }

    for (const setState of setStatesList) {
      if (!this.setStates.has(setState.setId)) {
        this.setStates.set(setState.setId, []);
      }
      this.setStates.get(setState.setId).push(setState);
    }
  }

  /**
   * Evaluate the proposed states for a new scene against historical states.
   */
  evaluateContinuity(currentSceneNumber, newCharacterStates = [], newPropStates = [], newSetStates = []) {
    const violations = [];

    // Evaluate character state continuity
    for (const newChar of newCharacterStates) {
      const history = this.characterStates.get(newChar.characterId) || [];
      const previousState = history.find(s => s.sceneNumber === currentSceneNumber - 1);
      
      if (previousState) {
        // Wounds shouldn't magically disappear
        previousState.wounds.forEach(wound => {
          if (!newChar.wounds.includes(wound)) {
            violations.push(`Continuity Error: Character '${newChar.characterId}' had wound '${wound}' in scene ${previousState.sceneNumber}, but it is missing in scene ${currentSceneNumber}.`);
          }
        });

        // Held props tracking
        previousState.heldProps.forEach(propId => {
            if (!newChar.heldProps.includes(propId)) {
                 // Check if the prop was explicitly dropped/transferred in newPropStates
                 const propCurrent = newPropStates.find(p => p.propId === propId);
                 if (!propCurrent || propCurrent.location === `Character:${newChar.characterId}`) {
                     violations.push(`Continuity Error: Character '${newChar.characterId}' was holding prop '${propId}' in scene ${previousState.sceneNumber}, but is no longer holding it without a recorded drop/transfer.`);
                 }
            }
        });
      }
    }

    // Evaluate prop state continuity
    for (const newProp of newPropStates) {
        const history = this.propStates.get(newProp.propId) || [];
        const previousState = history.find(s => s.sceneNumber === currentSceneNumber - 1);
        if (previousState) {
            // A broken prop shouldn't become new again
            if (previousState.condition === 'broken' && newProp.condition !== 'broken') {
                 violations.push(`Continuity Error: Prop '${newProp.name}' was broken in scene ${previousState.sceneNumber}, but is marked as '${newProp.condition}' in scene ${currentSceneNumber}.`);
            }
        }
    }

    // Evaluate set state continuity (persistent location memory)
    for (const newSet of newSetStates) {
      const history = this.setStates.get(newSet.setId) || [];
      // Find the most recent state for this set, even if it was multiple scenes ago
      const previousStates = history.filter(s => s.sceneNumber < currentSceneNumber).sort((a, b) => b.sceneNumber - a.sceneNumber);
      const previousState = previousStates.length > 0 ? previousStates[0] : null;

      if (previousState) {
        previousState.damagedObjects.forEach(damage => {
          if (!newSet.damagedObjects.includes(damage)) {
            violations.push(`Continuity Error: Location '${newSet.setId}' had '${damage}' from scene ${previousState.sceneNumber}, but it is missing in scene ${currentSceneNumber}.`);
          }
        });
      }
    }

    return {
      isValid: violations.length === 0,
      violations
    };
  }
}

export default new ContinuityService();

