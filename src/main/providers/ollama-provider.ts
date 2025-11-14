import { IModelProvider, Message } from '../model-provider';

export class OllamaModelProvider implements IModelProvider {
  private readonly baseUrl = 'http://localhost:11434';

  async generateResponse(modelId: string, prompt: string, history: Message[]): Promise<string> {
    const systemPrompt = this.buildSystemPrompt();
    
    // Build messages array for Ollama API
    const messages = [
      { role: 'system', content: systemPrompt },
      ...history.map((msg) => ({ role: msg.role, content: msg.content })),
      { role: 'user', content: prompt },
    ];

    const response = await fetch(`${this.baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: modelId,
        messages,
        stream: false,
      }),
    });

    if (!response.ok) {
      throw new Error(`Ollama API error: ${response.statusText}`);
    }

    const data = await response.json();
    return data.message?.content || data.response || '';
  }

  private buildSystemPrompt(): string {
    // System prompt as per agent.md requirement
    return `You are GENT, a desktop AI assistant. Be helpful, concise, and direct.`;
  }

  async listAvailableModels(): Promise<any[]> {
    try {
      const response = await fetch(`${this.baseUrl}/api/tags`);
      if (!response.ok) {
        return [];
      }
      const data = await response.json();
      return data.models || [];
    } catch {
      return [];
    }
  }

  async getCurrentModel(): Promise<any | null> {
    return null;
  }

  async setCurrentModel(_modelId: string): Promise<boolean> {
    return true;
  }
}

