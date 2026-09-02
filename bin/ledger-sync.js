#!/usr/bin/env node
import { agentRegistry } from '../src/agents/agentRegistry.js';
import { AGENT_ROLES } from '../src/utils/constants.js';
import continuityService from '../src/services/continuityService.js';
import { logger } from '../src/utils/logger.js';

class StandaloneContinuityTester {
  constructor() {
    this.criticAgent = agentRegistry.get(AGENT_ROLES.CRITIC);
  }

  async processSceneWorkflow(sceneNumber, screenplayText, rawMetadata = {}) {
    // 1. Extract character states and prop states from the generation output
    const characterStates = rawMetadata.characterStates || [];
    const propStates = rawMetadata.propStates || [];
    const setStates = rawMetadata.setStates || [];

    // 2. Run deterministic continuity checks
    const continuityEval = continuityService.evaluateContinuity(
      sceneNumber,
      characterStates,
      propStates,
      setStates
    );
    
    // Adapt to use the internal array to match your snippet's logic structure
    const continuityViolations = continuityEval.violations;

    if (continuityViolations.length > 0) {
      logger.warn(`[ContinuityLens] Detected ${continuityViolations.length} violation(s) in Scene ${sceneNumber}:`);
      continuityViolations.forEach(v => logger.warn(` - ${v}`));
    } else {
      logger.info(`[ContinuityLens] Scene ${sceneNumber} passed all continuity checks.`);
    }
    
    // Record state for the next scene
    continuityService.recordState(sceneNumber, characterStates, propStates, setStates);

    // 3. Pass the violations into the Critic Agent audit
    const auditResult = await this.criticAgent.auditScene({
      scene: {
        sceneNumber,
        script: screenplayText,
        slugline: 'INT. DEMO SCENE',
      },
      directorVision: { tone: 'Serious', directorStatement: 'Keep it tight.' },
      fullProjectOverview: 'Continuity demo test.',
      continuityViolations: continuityViolations
    });

    return {
      sceneNumber,
      screenplayText,
      continuityViolations,
      auditResult: auditResult.result
    };
  }
}

async function runDemo() {
  const tester = new StandaloneContinuityTester();
  
  logger.info("🎬 Simulating Scene 1: Setting the baseline state...");
  await tester.processSceneWorkflow(1, "John holds the amulet. He is bleeding. He smashes the window in the living room.", {
    characterStates: [
      { characterId: 'John', sceneNumber: 1, wounds: ['bleeding arm'], heldProps: ['Amulet'] }
    ],
    propStates: [
      { propId: 'Amulet', name: 'Amulet', sceneNumber: 1, condition: 'glowing' }
    ],
    setStates: [
      { setId: 'INT_LIVING_ROOM', sceneNumber: 1, damagedObjects: ['broken window'] }
    ]
  });

  logger.info("\n🎬 Simulating Scene 3: Returning to the living room with a continuity error...");
  const result = await tester.processSceneWorkflow(3, "John runs into the living room. His arm is fine, he forgot the amulet, and the window is fully intact.", {
    characterStates: [
      { characterId: 'John', sceneNumber: 3, wounds: [], heldProps: [] }
    ],
    propStates: [
      { propId: 'Amulet', name: 'Amulet', sceneNumber: 3, condition: 'glowing', location: 'unknown' }
    ],
    setStates: [
      { setId: 'INT_LIVING_ROOM', sceneNumber: 3, damagedObjects: [] }
    ]
  });

  logger.info("\n📝 Critic Agent Audit Response:");
  console.log(JSON.stringify(result.auditResult, null, 2));
}

runDemo().catch(console.error);

