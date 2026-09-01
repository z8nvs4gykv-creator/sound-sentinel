export class SetState {
  constructor({
    setId,
    sceneNumber,
    damagedObjects = [],
    isLocked = false,
    lightingCondition = 'default',
    customProperties = {}
  } = {}) {
    this.setId = setId; // e.g., 'INT. LIVING ROOM'
    this.sceneNumber = sceneNumber;
    this.damagedObjects = damagedObjects; // e.g., ['broken window', 'smashed vase']
    this.isLocked = isLocked;
    this.lightingCondition = lightingCondition;
    this.customProperties = customProperties; // Additional persistent set properties
  }
}

