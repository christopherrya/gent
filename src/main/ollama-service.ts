import { getDeskgentSystemPrompt } from './system-prompt';

// Electron's Node.js environment may not have fetch, use node-fetch
import fetch from 'node-fetch';

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export class OllamaService {
  private readonly baseUrl = 'http://localhost:11434';
  private defaultModel = 'llama3.2';

  async checkConnection(): Promise<{ connected: boolean; error?: string }> {
    try {
      const response = await fetch(`${this.baseUrl}/api/tags`, {
        method: 'GET',
        timeout: 3000,
      } as any);
      return { connected: response.ok };
    } catch (error) {
      return {
        connected: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  async listModels(): Promise<string[]> {
    try {
      const response = await fetch(`${this.baseUrl}/api/tags`);
      if (!response.ok) return [];
      const data = await response.json() as { models?: Array<{ name: string }> };
      return data.models?.map(m => m.name) || [];
    } catch {
      return [];
    }
  }

  async chat(messages: ChatMessage[], model?: string): Promise<string> {
    const systemPrompt = getDeskgentSystemPrompt();
    const modelName = model || this.defaultModel;

    const payload = {
      model: modelName,
      messages: [
        { role: 'system', content: systemPrompt },
        ...messages.map(m => ({
          role: m.role,
          content: m.content,
        })),
      ],
      stream: false,
    };

    try {
      const response = await fetch(`${this.baseUrl}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        timeout: 300000, // 5 minutes
      } as any);

      if (!response.ok) {
        const text = await response.text();
        console.error('Ollama error:', text);
        return 'It appears the local model is not responding correctly. Kindly ensure Ollama is running and the chosen model is available.';
      }

      const json = await response.json() as { message?: { role?: string; content?: string }; response?: string };
      const content = json?.message?.content || json?.response;

      if (!content) {
        return 'I am afraid the response from the local model was empty. Please try again in a moment.';
      }

      return content;
    } catch (err) {
      console.error('Error contacting Ollama:', err);
      return 'I could not reach the local model. Please verify that Ollama is installed, running, and listening on port 11434.';
    }
  }

  setDefaultModel(model: string): void {
    this.defaultModel = model;
  }

  getDefaultModel(): string {
    return this.defaultModel;
  }
}

