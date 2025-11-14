import { spawn } from 'child_process';
import * as path from 'path';
import { IModelProvider, Message } from '../model-provider';

export class MLXModelProvider implements IModelProvider {
  private pythonScriptPath: string;

  constructor() {
    // Path to Python script that handles MLX model inference
    this.pythonScriptPath = path.join(__dirname, '../../python/mlx_inference.py');
  }

  async generateResponse(modelId: string, prompt: string, history: Message[]): Promise<string> {
    return new Promise((resolve, reject) => {
      // Build conversation context from history
      const systemPrompt = this.buildSystemPrompt();
      const conversationContext = this.buildConversationContext(history, prompt);

      // Spawn Python process to run MLX model
      const pythonProcess = spawn('python3', [
        this.pythonScriptPath,
        '--model', modelId,
        '--prompt', conversationContext,
        '--system-prompt', systemPrompt,
      ]);

      let stdout = '';
      let stderr = '';

      pythonProcess.stdout.on('data', (data) => {
        stdout += data.toString();
      });

      pythonProcess.stderr.on('data', (data) => {
        stderr += data.toString();
      });

      pythonProcess.on('close', (code) => {
        if (code !== 0) {
          reject(new Error(`MLX inference failed: ${stderr || 'Unknown error'}`));
          return;
        }

        try {
          const response = JSON.parse(stdout);
          resolve(response.text || response.response || stdout);
        } catch {
          // If not JSON, return raw output
          resolve(stdout.trim());
        }
      });

      pythonProcess.on('error', (error) => {
        reject(new Error(`Failed to start MLX inference: ${error.message}`));
      });
    });
  }

  private buildSystemPrompt(): string {
    // System prompt as per agent.md requirement
    return `You are GENT, a desktop AI assistant. Be helpful, concise, and direct.`;
  }

  private buildConversationContext(history: Message[], currentPrompt: string): string {
    const context: string[] = [];

    history.forEach((msg) => {
      if (msg.role === 'system') {
        context.push(`System: ${msg.content}`);
      } else if (msg.role === 'user') {
        context.push(`User: ${msg.content}`);
      } else if (msg.role === 'assistant') {
        context.push(`Assistant: ${msg.content}`);
      }
    });

    context.push(`User: ${currentPrompt}`);
    context.push(`Assistant:`);

    return context.join('\n');
  }

  async listAvailableModels(): Promise<any[]> {
    // MLX models are managed through the main ModelProvider
    return [];
  }

  async getCurrentModel(): Promise<any | null> {
    return null;
  }

  async setCurrentModel(_modelId: string): Promise<boolean> {
    return true;
  }
}

