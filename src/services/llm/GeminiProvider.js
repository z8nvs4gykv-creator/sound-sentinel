import { BaseLLMProvider } from './BaseLLMProvider.js';

export class GeminiProvider extends BaseLLMProvider {
  constructor({
    apiKey = '',
    model = 'gemini-2.5-flash',
    isVertex = false,
    vertexProjectId = '',
    vertexLocation = 'us-central1',
    vertexAccessToken = '',
  } = {}) {
    super(isVertex ? 'vertex' : 'gemini');
    this.apiKey = apiKey;
    this.model = model;
    this.isVertex = isVertex;
    this.vertexProjectId = vertexProjectId;
    this.vertexLocation = vertexLocation;
    this.vertexAccessToken = vertexAccessToken;
  }

  getEndpoint() {
    if (this.isVertex) {
      return `https://${this.vertexLocation}-aiplatform.googleapis.com/v1/projects/${this.vertexProjectId}/locations/${this.vertexLocation}/publishers/google/models/${this.model}:generateContent`;
    }
    return `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent?key=${this.apiKey}`;
  }

  getHeaders() {
    const headers = { 'Content-Type': 'application/json' };
    if (this.isVertex && this.vertexAccessToken) {
      headers.Authorization = `Bearer ${this.vertexAccessToken}`;
    }
    return headers;
  }

  async generateCompletion({ systemPrompt = '', prompt = '', temperature = 0.7, jsonMode = false }) {
    if (!this.isVertex && !this.apiKey) {
      throw new Error('GEMINI_API_KEY is not set in environment or configuration.');
    }

    if (this.isVertex && !this.vertexProjectId) {
      throw new Error('VERTEX_PROJECT_ID is not configured for Vertex AI provider.');
    }

    const endpoint = this.getEndpoint();
    const headers = this.getHeaders();

    const requestBody = {
      contents: [
        {
          role: 'user',
          parts: [{ text: prompt }],
        },
      ],
      generationConfig: {
        temperature,
        ...(jsonMode && { responseMimeType: 'application/json' }),
      },
    };

    if (systemPrompt) {
      requestBody.systemInstruction = {
        parts: [{ text: systemPrompt }],
      };
    }

    let response;
    let attempt = 0;
    const maxRetries = 3;
    const delays = [2000, 4000, 8000];

    while (attempt <= maxRetries) {
      response = await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(requestBody),
      });

      if (response.ok) {
        break;
      }

      if ((response.status === 503 || response.status === 429) && attempt < maxRetries) {
        console.warn(`[GeminiProvider] Received ${response.status} from API. Retrying in ${delays[attempt] / 1000}s... (Attempt ${attempt + 1}/${maxRetries})`);
        await new Promise((resolve) => setTimeout(resolve, delays[attempt]));
        attempt++;
      } else {
        const errText = await response.text();
        throw new Error(
          `Gemini/Vertex AI error [${response.status}]: ${errText}`
        );
      }
    }

    const data = await response.json();
    const candidate = data.candidates?.[0];

    if (!candidate || !candidate.content?.parts?.[0]?.text) {
      const finishReason = candidate?.finishReason || 'UNKNOWN';
      throw new Error(`Gemini response was empty or blocked. Finish reason: ${finishReason}`);
    }

    return candidate.content.parts[0].text;
  }

  async generateJSON({ systemPrompt = '', prompt = '', temperature = 0.7 }) {
    const text = await this.generateCompletion({
      systemPrompt: `${systemPrompt}\nIMPORTANT: You must return valid JSON only matching the schema requested.`,
      prompt,
      temperature,
      jsonMode: true,
    });

    try {
      const cleaned = text.replace(/```json\s*/gi, '').replace(/```\s*$/gi, '').trim();
      return JSON.parse(cleaned);
    } catch (err) {
      throw new Error(`Failed to parse Gemini JSON output: ${err.message}\nRaw response:\n${text}`);
    }
  }
}
