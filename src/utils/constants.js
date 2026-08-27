export const AGENT_ROLES = {
  DIRECTOR: 'director',
  SCREENWRITER: 'screenwriter',
  CINEMATOGRAPHER: 'cinematographer',
  SOUND_DESIGNER: 'sound_designer',
  CRITIC: 'critic',
};

export const WORKFLOW_MODES = {
  SEQUENTIAL: 'sequential',   // Linear pipeline (Vision -> Script -> Visuals -> Audio -> Critique)
  PARALLEL: 'parallel',       // Parallel scene enrichment (Visuals & Audio concurrently)
  ITERATIVE: 'iterative',     // Dialogue/critique loop between Writer & Critic until approved
};

export const WORKFLOW_STATUS = {
  IDLE: 'idle',
  PENDING: 'pending',
  RUNNING: 'running',
  COMPLETED: 'completed',
  FAILED: 'failed',
  PAUSED: 'paused',
};

export const GENRES = [
  'Sci-Fi',
  'Cyberpunk',
  'Noir / Neo-Noir',
  'Psychological Thriller',
  'Drama',
  'Action / Adventure',
  'Horror',
  'Fantasy',
  'Comedy',
  'Documentary',
];

export const ASPECT_RATIOS = [
  '2.39:1 (Anamorphic Widescreen)',
  '1.85:1 (Standard Theatrical)',
  '16:9 (Modern Digital / TV)',
  '4:3 (Classic Academy / Vintage)',
  '1:1 (Square Artistic)',
];

export const CAMERA_SHOT_TYPES = [
  'Extreme Wide Shot (EWS)',
  'Wide Shot (WS)',
  'Medium Shot (MS)',
  'Close-Up (CU)',
  'Extreme Close-Up (ECU)',
  'Over-the-Shoulder (OTS)',
  'Dutch Angle',
  'Bird\'s Eye View / Overhead',
  'Low Angle Hero Shot',
  'Steadicam Tracking Shot',
];
