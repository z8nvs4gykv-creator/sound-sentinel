import { config } from '../../config/index.js';
import { MockProvider } from './MockProvider.js';
import { GeminiProvider } from './GeminiProvider.js';
import { logger } from '../../utils/logger.js';

export class LLMProviderFactory {
  static getProvider(overrideType = null) {
    const providerType = (overrideType || config.llm.provider || 'mock').toLowerCase();

    switch (providerType) {
      case 'gemini':
      case 'google':
        if (!config.llm.geminiApiKey) {
          logger.warn('GEMINI_API_KEY is missing in environment. Falling back to MockProvider.');
          return new MockProvider();
        }
        return new GeminiProvider({
          apiKey: config.llm.geminiApiKey,
          model: config.llm.geminiModel,
          isVertex: false,
        });

      case 'vertex':
      case 'vertexai':
        if (!config.llm.vertexProjectId) {
          logger.warn('VERTEX_PROJECT_ID is missing in environment. Falling back to MockProvider.');
          return new MockProvider();
        }
        return new GeminiProvider({
          model: config.llm.geminiModel,
          isVertex: true,
          vertexProjectId: config.llm.vertexProjectId,
          vertexLocation: config.llm.vertexLocation,
          vertexAccessToken: config.llm.vertexAccessToken,
        });

      case 'mock':
      default:
        return new MockProvider();
    }
  }
}
