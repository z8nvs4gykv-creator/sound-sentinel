export class CharacterState {
  constructor({
    characterId,
    sceneNumber,
    costume = 'default outfit',
    wounds = [],
    physicalState = 'healthy',
    heldProps = []
  } = {}) {
    this.characterId = characterId;
    this.sceneNumber = sceneNumber;
    this.costume = costume;
    this.wounds = wounds; // Array of strings e.g. ['cut on left cheek', 'limp in right leg']
    this.physicalState = physicalState; // e.g., 'exhausted', 'wet', 'dirty'
    this.heldProps = heldProps; // Array of prop IDs held by the character
  }
}

