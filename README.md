# GENT

Desktop AI assistant powered by local LLM (MLX/Ollama).

## Setup

1. Install dependencies:
```bash
npm install
```

2. Install Python dependencies for MLX:
```bash
pip install -r python/requirements.txt
```

3. Download MLX models (models will be downloaded automatically on first use via mlx-lm)

4. Run in development:
```bash
npm run dev
```

5. Build for production:
```bash
npm run build
npm start
```

## Architecture

- **Main Process**: Electron main process handling IPC and model providers
- **Renderer Process**: React UI for chat interface
- **Model Providers**: 
  - MLX Provider: Runs MLX models via Python bridge
  - Ollama Provider: Connects to Ollama API (localhost:11434)
- **Chat Manager**: Manages chat threads stored in JSON format

## Models

The following MLX models are pre-configured:
- GPT-OSS 20B MXFP4 Q8
- Qwen3 4B Instruct
- Qwen3 8B MLX 4bit
- Qwen3 14B MLX 4bit
- Qwen3 1.7B MLX 6bit

