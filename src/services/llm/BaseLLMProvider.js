export class BaseLLMProvider {
  constructor(providerName = 'base') {
    this.providerName = providerName;
  }

  async generateCompletion({ systemPrompt, prompt, temperature = 0.7 }) {
    throw new Error(`generateCompletion must be implemented by subclass ${this.constructor.name}`);
  }

  async generateJSON({ systemPrompt, prompt, temperature = 0.7 }) {
    const text = await this.generateCompletion({
      systemPrompt: `${systemPrompt}\nIMPORTANT: Respond strictly in valid JSON without markdown formatting or backticks.`,
      prompt,
      temperature,
    });

    try {
      const clean = text.replace(/```json\s*/gi, '').replace(/```\s*$/gi, '').trim();
      return JSON.parse(clean);
    } catch (err) {
      throw new Error(`Failed to parse JSON response from LLM: ${err.message}\nRaw response:\n${text}`);
    }
  }
}
