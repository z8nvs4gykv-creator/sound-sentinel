export class ExportService {
  /**
   * Export the project screenplay into Fountain syntax (.fountain)
   */
  static toFountain(project) {
    let output = `Title: ${project.title}\n`;
    output += `Credit: Created by Cinema Agent Tool\n`;
    output += `Genre: ${project.genre}\n`;
    output += `Draft date: ${new Date().toLocaleDateString()}\n\n`;
    output += `===\n\n`;

    if (project.directorVision?.directorStatement) {
      output += `/* DIRECTORIAL VISION:\n${project.directorVision.directorStatement}\nVisual Style: ${project.directorVision.visualStyle}\nTone: ${project.directorVision.tone} */\n\n`;
    }

    for (const scene of project.scenes) {
      output += `\n${scene.slugline}\n\n`;
      output += `${scene.script}\n\n`;

      if (scene.cinematography) {
        output += `/* SHOT NOTE: ${scene.cinematography.shotType} | ${scene.cinematography.cameraMotion} | Lighting: ${scene.cinematography.lighting} */\n\n`;
      }
      if (scene.soundDesign) {
        output += `/* AUDIO NOTE: ${scene.soundDesign.scoreMood} | Foley: ${(scene.soundDesign.foleyEffects || []).join(', ')} */\n\n`;
      }
    }

    return output;
  }

  /**
   * Export full project story bible & production package
   */
  static toProductionPackage(project) {
    return {
      metadata: {
        id: project.id,
        title: project.title,
        genre: project.genre,
        logline: project.logline,
        premise: project.premise,
        aspectRatio: project.aspectRatio,
        targetDurationMinutes: project.targetDurationMinutes,
        exportedAt: new Date().toISOString(),
      },
      directorTreatment: project.directorVision,
      screenplayFountain: this.toFountain(project),
      sceneBreakdown: project.scenes.map((s) => ({
        sceneNumber: s.sceneNumber,
        slugline: s.slugline,
        summary: s.summary,
        characters: s.characters,
        cinematography: s.cinematography,
        soundDesign: s.soundDesign,
        critique: s.critiqueNotes,
      })),
      agentActivityCount: project.logs.length,
    };
  }
}
