/**
 * Programmatic example of using the Multi-Agent Cinema Tool
 * Run with: npm run example
 */
import { CinemaService } from '../src/services/cinemaService.js';
import { ExportService } from '../src/services/exportService.js';
import { WORKFLOW_MODES } from '../src/utils/constants.js';
import { logger } from '../src/utils/logger.js';

async function main() {
  logger.info('🎬 Starting Programmatic Cinema Production Pipeline Example...');

  // 1. Create Cinema Project
  const project = CinemaService.createProject({
    title: 'Neon Odyssey',
    genre: 'Cyberpunk Thriller',
    logline: 'A rogue AI memory retrieval specialist discovers an encrypted broadcast from an extinct colony.',
    premise: 'Deep in the neon-drenched sectors of Orbital Sector 4, Iris decrypts an artifact that begins erasing the space station’s navigation grids.',
    targetDurationMinutes: 15,
  });

  logger.info(`Created project: "${project.title}" (ID: ${project.id})`);

  // 2. Execute Multi-Agent Workflow
  logger.info('Launching multi-agent workflow (Sequential Mode)...');
  await CinemaService.runWorkflow(project.id, WORKFLOW_MODES.SEQUENTIAL);

  // 3. Inspect Results
  const completedProject = CinemaService.getProject(project.id);
  logger.info(`\n🎉 Production Complete! Total Scenes: ${completedProject.scenes.length}`);
  logger.info(`Director Statement: ${completedProject.directorVision.directorStatement}`);
  logger.info(`Visual Style: ${completedProject.directorVision.visualStyle}`);

  for (const scene of completedProject.scenes) {
    logger.info(`\n--- Scene #${scene.sceneNumber}: ${scene.slugline} ---`);
    logger.info(`Shot: ${scene.cinematography.shotType}`);
    logger.info(`Visual Prompt: ${scene.cinematography.visualPrompt}`);
    logger.info(`Score Mood: ${scene.soundDesign.scoreMood}`);
    logger.info(`Critique Score: ${scene.critiqueNotes[0]?.note?.overallScore || 'N/A'}/10`);
  }

  // 4. Export to Fountain screenplay format
  const fountainScript = ExportService.toFountain(completedProject);
  logger.info('\n--- Fountain Screenplay Preview ---\n');
  logger.info(fountainScript.slice(0, 400) + '...\n');
}

main().catch((err) => {
  logger.error('Error running example workflow:', err);
});
