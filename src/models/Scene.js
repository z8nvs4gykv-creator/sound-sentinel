import crypto from 'node:crypto';

export class Scene {
  constructor({
    id = null,
    sceneNumber = 1,
    slugline = 'INT. UNKNOWN LOCATION - NIGHT',
    summary = '',
    characters = [],
    script = '',
    cinematography = {
      shotType: 'Wide Shot (WS)',
      cameraMotion: 'Static with slow push-in',
      lighting: 'Atmospheric natural lighting',
      colorPalette: ['#1a1a24', '#e29578', '#006d77'],
      visualPrompt: '',
    },
    soundDesign = {
      scoreMood: 'Tense atmospheric drone',
      tempo: 'Adagio (60-70 BPM)',
      foleyEffects: [],
      audioTransitions: 'Fade in',
    },
    critiqueNotes = [],
  } = {}) {
    this.id = id || crypto.randomUUID();
    this.sceneNumber = sceneNumber;
    this.slugline = slugline;
    this.summary = summary;
    this.characters = characters;
    this.script = script;
    this.cinematography = cinematography;
    this.soundDesign = soundDesign;
    this.critiqueNotes = critiqueNotes;
    this.updatedAt = new Date().toISOString();
  }

  updateScript(script) {
    this.script = script;
    this.updatedAt = new Date().toISOString();
  }

  updateCinematography(details) {
    this.cinematography = { ...this.cinematography, ...details };
    this.updatedAt = new Date().toISOString();
  }

  updateSoundDesign(details) {
    this.soundDesign = { ...this.soundDesign, ...details };
    this.updatedAt = new Date().toISOString();
  }

  addCritique(note) {
    this.critiqueNotes.push({
      timestamp: new Date().toISOString(),
      note,
    });
    this.updatedAt = new Date().toISOString();
  }
}
