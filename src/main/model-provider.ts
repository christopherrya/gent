import { MLXModelProvider } from './providers/mlx-provider';
import { OllamaModelProvider } from './providers/ollama-provider';

export interface ModelConfig {
  id: string;
  name: string;
  provider: 'mlx' | 'ollama';
  path?: string; // For MLX models
  model?: string; // For Ollama models
  format: 'mlx' | 'gguf' | 'other';
  size?: string;
  downloads?: number;
  likes?: number;
}

export interface IModelProvider {
  generateResponse(modelId: string, prompt: string, history: Message[]): Promise<string>;
  listAvailableModels(): Promise<ModelConfig[]>;
  getCurrentModel(): Promise<ModelConfig | null>;
  setCurrentModel(modelId: string): Promise<boolean>;
}

export interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp?: number;
}

export class ModelProvider implements IModelProvider {
  private providers: Map<'mlx' | 'ollama', IModelProvider>;
  private currentModelId: string | null = null;
  private models: ModelConfig[] = [];

  constructor() {
    this.providers = new Map([
      ['mlx', new MLXModelProvider()],
      ['ollama', new OllamaModelProvider()],
    ]);

    // Initialize with MLX models from the image
    this.initializeModels();
  }

  private initializeModels(): void {
    this.models = [
      {
        id: 'gpt-oss-20b-mxfp4-q8',
        name: 'GPT-OSS 20B MXFP4 Q8',
        provider: 'mlx',
        path: 'mlx-community/gpt-oss-20b-MXFP4-Q8',
        format: 'mlx',
        downloads: 832290,
        likes: 16,
      },
      {
        id: 'qwen3-4b-instruct',
        name: 'Qwen3 4B Instruct',
        provider: 'mlx',
        path: 'mlx-community/Qwen3-4B-Instruct-2507',
        format: 'mlx',
        downloads: 1960,
        likes: 5,
      },
      {
        id: 'qwen3-8b-mlx-4bit',
        name: 'Qwen3 8B MLX 4bit',
        provider: 'mlx',
        path: 'Qwen/Qwen3-8B-MLX-4bit',
        format: 'mlx',
        downloads: 261,
        likes: 5,
      },
      {
        id: 'qwen3-14b-mlx-4bit',
        name: 'Qwen3 14B MLX 4bit',
        provider: 'mlx',
        path: 'Qwen/Qwen3-14B-MLX-4bit',
        format: 'mlx',
        downloads: 243,
        likes: 5,
      },
      {
        id: 'qwen3-1.7b-mlx-6bit',
        name: 'Qwen3 1.7B MLX 6bit',
        provider: 'mlx',
        path: 'Qwen/Qwen3-1.7B-MLX-6bit',
        format: 'mlx',
        downloads: 130,
        likes: 2,
      },
    ];

    // Set default model
    if (this.models.length > 0) {
      this.currentModelId = this.models[0].id;
    }
  }

  async generateResponse(modelId: string, prompt: string, history: Message[]): Promise<string> {
    const model = this.models.find((m) => m.id === modelId);
    if (!model) {
      throw new Error(`Model ${modelId} not found`);
    }

    const provider = this.providers.get(model.provider);
    if (!provider) {
      throw new Error(`Provider ${model.provider} not available`);
    }

    return provider.generateResponse(modelId, prompt, history);
  }

  async listAvailableModels(): Promise<ModelConfig[]> {
    return this.models;
  }

  async getCurrentModel(): Promise<ModelConfig | null> {
    if (!this.currentModelId) {
      return null;
    }
    return this.models.find((m) => m.id === this.currentModelId) || null;
  }

  async setCurrentModel(modelId: string): Promise<boolean> {
    const model = this.models.find((m) => m.id === modelId);
    if (model) {
      this.currentModelId = modelId;
      return true;
    }
    return false;
  }
}

