import dotenv from 'dotenv';
dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '3000', 10),
  env: process.env.NODE_ENV || 'development',
  host: process.env.HOST || 'localhost',
  llm: {
    provider: process.env.LLM_PROVIDER || 'mock', // 'gemini' | 'vertex' | 'mock'
    geminiApiKey: process.env.GEMINI_API_KEY || '',
    geminiModel: process.env.GEMINI_MODEL || 'gemini-1.5-flash',
    // Vertex AI specifics
    vertexProjectId: process.env.VERTEX_PROJECT_ID || '',
    vertexLocation: process.env.VERTEX_LOCATION || 'us-central1',
    vertexAccessToken: process.env.VERTEX_ACCESS_TOKEN || '',
  },
  cinema: {
    defaultMaxScenes: parseInt(process.env.DEFAULT_MAX_SCENES || '5', 10),
    autoCritiquePass: process.env.AUTO_CRITIQUE_PASS !== 'false',
  },
};
