import { OllamaService, ChatMessage } from './ollama-service';
import { MLXService, MLXModel } from './mlx-service';

export type ModelProviderType = 'ollama' | 'mlx';

export interface UnifiedModel {
  id: string;
  name: string;
  provider: ModelProviderType;
  available: boolean;
  downloads?: number;
  likes?: number;
  size?: string;
}

export class ModelProvider {
  private ollamaService: OllamaService;
  private mlxService: MLXService;
  private currentModel: UnifiedModel | null = null;

  constructor() {
    this.ollamaService = new OllamaService();
    this.mlxService = new MLXService();
  }

  async listAllModels(): Promise<UnifiedModel[]> {
    const models: UnifiedModel[] = [];

    // Get Ollama models
    try {
      const ollamaConnected = await this.ollamaService.checkConnection();
      if (ollamaConnected.connected) {
        const ollamaModels = await this.ollamaService.listModels();
        ollamaModels.forEach((modelName) => {
          models.push({
            id: `ollama:${modelName}`,
            name: modelName,
            provider: 'ollama',
            available: true,
          });
        });
      }
    } catch (error) {
      console.error('Error fetching Ollama models:', error);
    }

    // Get MLX models
    try {
      const mlxAvailable = await this.mlxService.checkAvailability();
      const mlxModels = this.mlxService.listModels();
      mlxModels.forEach((model) => {
        models.push({
          id: `mlx:${model.id}`,
          name: model.name,
          provider: 'mlx',
          available: mlxAvailable.available,
          downloads: model.downloads,
          likes: model.likes,
        });
      });
    } catch (error) {
      console.error('Error fetching MLX models:', error);
    }

    return models;
  }

  async chat(messages: ChatMessage[], modelId: string): Promise<string> {
    const [provider, modelName] = modelId.split(':');
    
    if (provider === 'ollama') {
      return this.ollamaService.chat(messages, modelName);
    } else if (provider === 'mlx') {
      return this.mlxService.chat(messages, modelName);
    } else {
      throw new Error(`Unknown provider: ${provider}`);
    }
  }

  setCurrentModel(model: UnifiedModel): void {
    this.currentModel = model;
  }

  getCurrentModel(): UnifiedModel | null {
    return this.currentModel;
  }

  async checkProviders(): Promise<{
    ollama: { available: boolean; error?: string };
    mlx: { available: boolean; error?: string };
  }> {
    const ollamaCheck = await this.ollamaService.checkConnection();
    const mlxCheck = await this.mlxService.checkAvailability();

    return {
      ollama: {
        available: ollamaCheck.connected,
        error: ollamaCheck.error,
      },
      mlx: mlxCheck,
    };
  }
}

