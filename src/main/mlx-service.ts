import { spawn } from 'child_process';
import * as path from 'path';
import { app } from 'electron';
import { getGentSystemPrompt } from './system-prompt';

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface MLXModel {
  id: string;
  name: string;
  path: string;
  format: 'mlx';
  downloads?: number;
  likes?: number;
  size?: string;
}

export class MLXService {
  private pythonScriptPath: string;
  private availableModels: MLXModel[];

  constructor() {
    // Path to Python script that handles MLX model inference
    // Python script is at project root/python/mlx_inference.py
    const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;
    if (isDev) {
      this.pythonScriptPath = path.join(__dirname, '../../python/mlx_inference.py');
    } else {
      // In production, Python script should be bundled or accessible
      this.pythonScriptPath = path.join(process.resourcesPath || __dirname, '../python/mlx_inference.py');
    }
    
    // Initialize with MLX models from the image
    this.availableModels = [
      {
        id: 'gpt-oss-20b-mxfp4-q8',
        name: 'GPT-OSS 20B MXFP4 Q8',
        path: 'mlx-community/gpt-oss-20b-MXFP4-Q8',
        format: 'mlx',
        downloads: 832290,
        likes: 16,
      },
      {
        id: 'qwen3-4b-instruct',
        name: 'Qwen3 4B Instruct',
        path: 'mlx-community/Qwen3-4B-Instruct-2507',
        format: 'mlx',
        downloads: 1960,
        likes: 5,
      },
      {
        id: 'qwen3-8b-mlx-4bit',
        name: 'Qwen3 8B MLX 4bit',
        path: 'Qwen/Qwen3-8B-MLX-4bit',
        format: 'mlx',
        downloads: 261,
        likes: 5,
      },
      {
        id: 'qwen3-14b-mlx-4bit',
        name: 'Qwen3 14B MLX 4bit',
        path: 'Qwen/Qwen3-14B-MLX-4bit',
        format: 'mlx',
        downloads: 243,
        likes: 5,
      },
      {
        id: 'qwen3-1.7b-mlx-6bit',
        name: 'Qwen3 1.7B MLX 6bit',
        path: 'Qwen/Qwen3-1.7B-MLX-6bit',
        format: 'mlx',
        downloads: 130,
        likes: 2,
      },
    ];
  }

  async checkAvailability(): Promise<{ available: boolean; error?: string }> {
    return new Promise((resolve) => {
      const pythonProcess = spawn('python3', ['-c', 'import mlx_lm; print("ok")'], {
        stdio: ['ignore', 'pipe', 'pipe'],
      });

      let stdout = '';
      let stderr = '';

      pythonProcess.stdout.on('data', (data) => {
        stdout += data.toString();
      });

      pythonProcess.stderr.on('data', (data) => {
        stderr += data.toString();
      });

      pythonProcess.on('close', (code) => {
        if (code === 0 && stdout.trim() === 'ok') {
          resolve({ available: true });
        } else {
          resolve({
            available: false,
            error: 'MLX not installed. Install with: pip install mlx mlx-lm',
          });
        }
      });

      pythonProcess.on('error', (error) => {
        resolve({
          available: false,
          error: `Python not found or MLX not installed: ${error.message}`,
        });
      });
    });
  }

  listModels(): MLXModel[] {
    return this.availableModels;
  }

  async chat(messages: ChatMessage[], modelId: string): Promise<string> {
    const model = this.availableModels.find((m) => m.id === modelId);
    if (!model) {
      throw new Error(`MLX model ${modelId} not found`);
    }

    const systemPrompt = getGentSystemPrompt();
    
    // Build conversation context from messages
    const conversationContext = this.buildConversationContext(messages, systemPrompt);

    return new Promise((resolve, reject) => {
      // Spawn Python process to run MLX model
      const pythonProcess = spawn('python3', [
        this.pythonScriptPath,
        '--model', modelId,
        '--prompt', conversationContext,
        '--system-prompt', systemPrompt,
        '--max-tokens', '512',
        '--temp', '0.7',
      ], {
        cwd: path.resolve(__dirname, '../../'),
        stdio: ['pipe', 'pipe', 'pipe'],
      });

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
          if (response.error) {
            reject(new Error(response.error));
            return;
          }
          resolve(response.text || response.response || stdout.trim());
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

  private buildConversationContext(messages: ChatMessage[], systemPrompt: string): string {
    // Filter out system messages (they're handled separately)
    const conversationMessages = messages.filter((m) => m.role !== 'system');
    
    // Get the last user message as the prompt
    // The system prompt is passed separately, and the Python script will combine them
    let lastUserMessage: ChatMessage | undefined;
    for (let i = conversationMessages.length - 1; i >= 0; i--) {
      if (conversationMessages[i].role === 'user') {
        lastUserMessage = conversationMessages[i];
        break;
      }
    }
    
    if (!lastUserMessage) {
      return '';
    }

    // Build conversation history for context (excluding the last user message)
    const history: string[] = [];
    const lastIndex = conversationMessages.indexOf(lastUserMessage);
    const historyMessages = conversationMessages.slice(0, lastIndex);
    
    historyMessages.forEach((msg) => {
      if (msg.role === 'user') {
        history.push(`User: ${msg.content}`);
      } else if (msg.role === 'assistant') {
        history.push(`Assistant: ${msg.content}`);
      }
    });

    // Combine history with current prompt
    if (history.length > 0) {
      return `${history.join('\n')}\nUser: ${lastUserMessage.content}\nAssistant:`;
    }
    
    return `User: ${lastUserMessage.content}\nAssistant:`;
  }
}

