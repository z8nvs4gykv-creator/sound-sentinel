export class PropState {
  constructor({
    propId,
    name,
    sceneNumber,
    condition = 'new',
    location = 'unknown',
  } = {}) {
    this.propId = propId;
    this.name = name;
    this.sceneNumber = sceneNumber;
    this.condition = condition; // e.g., 'broken', 'bloody'
    this.location = location; // e.g. 'Character:John', 'Location:Table'
  }
}

