import { BaseLLMProvider } from './BaseLLMProvider.js';

export class MockProvider extends BaseLLMProvider {
  constructor() {
    super('mock');
  }

  async generateCompletion({ systemPrompt, prompt }) {
    // Artificial small latency to simulate agent reasoning
    await new Promise((resolve) => setTimeout(resolve, 150));
    return `[MOCK SYNTHESIS for prompt: ${prompt.slice(0, 80)}...]`;
  }

  async generateJSON({ systemPrompt = '', prompt = '', action = null, agentId = null }) {
    await new Promise((resolve) => setTimeout(resolve, 50));

    // Screenwriter / Script
    if (
      action === 'write_scene' ||
      agentId === 'screenwriter' ||
      prompt.includes('ACTION: write_scene') ||
      prompt.includes('Write a cinematic screenplay')
    ) {
      return {
        script: `INT. SUBTERRANEAN ARCHIVE - NIGHT\n\nFlickering terminal light cuts through thick amber dust.\n\nKAEL (30s, gaunt, eyes bloodshot) rapidly decodes a magnetic core module.\n\nECHO (V.O.)\n(distorted whisper)\nThe index was never meant to be read backwards, Kael.\n\nKAEL\n(without looking up)\nThen why did they leave the checksum open?\n\nA sudden hydraulic hiss echoes through the ventilation shaft.\n\nKAEL\n(tenses up)\nThey know.`,
        characters: ['Kael', 'Echo (V.O.)'],
        estimatedDurationSeconds: 75,
      };
    }

    // Cinematographer / Visuals / Shots
    if (
      action === 'plan_cinematography' ||
      agentId === 'cinematographer' ||
      prompt.includes('ACTION: plan_cinematography') ||
      prompt.includes('visual cinematography treatment')
    ) {
      return {
        shotType: 'Low Angle Medium Close-Up (MCU)',
        cameraMotion: 'Slow counter-clockwise dolly tracking into subject eyes',
        lens: '40mm Anamorphic T2.0',
        lighting: 'Single low-angle tungsten monitor glow, cold cyan edge rim light',
        colorPalette: ['#0d1b2a', '#1b263b', '#415a77', '#778da9', '#e0e1dd'],
        aspectRatio: '2.39:1',
        visualPrompt: 'Cinematic film still, low angle close up of weary archivist face illuminated by glowing terminal screens, anamorphic lens bokeh, deep shadows, 35mm film grain, 8k octane render style',
      };
    }

    // Sound Designer / Audio
    if (
      action === 'compose_soundscape' ||
      agentId === 'sound_designer' ||
      prompt.includes('ACTION: compose_soundscape') ||
      prompt.includes('soundscape and acoustic direction')
    ) {
      return {
        scoreMood: 'Sub-bass drone with oscillating modular synth pulses',
        tempo: '72 BPM, irregular heartbeat meter',
        foleyEffects: [
          'Mechanical key clicks with subtle metallic resonance',
          'Distant industrial air filtration hum',
          'Sudden high-pressure pneumatic door seal release',
        ],
        audioTransitions: 'Sudden high-pass filter cutoff entering the memory sequence',
        dynamicRange: 'Quiet intimate whispers shifting sharply to startling percussive impact',
      };
    }

    // Critic / Script Doctor
    if (
      action === 'audit_scene' ||
      agentId === 'critic' ||
      prompt.includes('ACTION: audit_scene') ||
      prompt.includes('Critique and audit Scene')
    ) {
      return {
        overallScore: 8.8,
        pacingAssessment: 'Taut and suspenseful; efficiently introduces stakes within the first 30 seconds.',
        strengths: [
          'Atmospheric world-building through environmental details',
          'Sharp, character-revealing dialogue subtext',
        ],
        critiqueNotes: [
          'Consider clarifying Echo\'s exact spatial presence (pure AI voice vs wireless comms)',
          'Ensure the transition to the rooftop sequence in Scene 2 maintains physical continuity of the magnetic core',
        ],
        approvedForProduction: true,
      };
    }

    // Director / Vision
    if (
      action === 'develop_vision' ||
      agentId === 'director' ||
      prompt.includes('ACTION: develop_vision') ||
      prompt.includes('directorial vision')
    ) {
      return {
        directorStatement: 'A visceral exploration of human identity under existential pressure, balancing high-contrast lighting with intimate character tension.',
        tone: 'Moody, cerebral, and relentlessly rhythmic',
        visualStyle: 'Neo-Noir with deep shadows, anamorphic lens flares, and rain-streaked neon reflections',
        pacing: 'Slow burn building into a percussive, high-stakes crescendo',
        colorPalette: ['#0B0C10', '#1F2833', '#C5C6C7', '#66FCF1', '#45A29E'],
        thematicMotifs: ['Reflections in fractured glass', 'Digital decay vs biological resilience'],
        suggestedSceneCount: 3,
        sceneOutlines: [
          {
            sceneNumber: 1,
            slugline: 'INT. SUBTERRANEAN ARCHIVE - NIGHT',
            summary: 'Protagonist discovers a corrupted memory drive revealing a suppressed historical anomaly.',
            characters: ['Kael (Archivist)', 'Echo (Synthesized Voice)'],
          },
          {
            sceneNumber: 2,
            slugline: 'EXT. ROOFTOP DRONE CORRIDOR - CONTINUOUS',
            summary: 'Kael flees surveillance sweeps through torrential rain across neon-lit skybridges.',
            characters: ['Kael', 'Pursuit Unit (Overwatch)'],
          },
          {
            sceneNumber: 3,
            slugline: 'INT. ABANDONED BROADCAST TOWER - DAWN',
            summary: 'The final confrontation where the truth must be transmitted before blackout.',
            characters: ['Kael', 'Director Vance (Antagonist)'],
          },
        ],
      };
    }

    // Generic fallback JSON
    return {
      status: 'success',
      agentResponse: 'Standard cinematic agent output generated successfully.',
      timestamp: new Date().toISOString(),
    };
  }
}
