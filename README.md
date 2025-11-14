# Deskgent

**The Gentleman's Agent for Desktop**

A self-hosted desktop AI assistant that runs entirely on your machine using a local LLM via Ollama.

## Features

- **Local-first**: All inference happens locally via Ollama - no cloud dependencies
- **Alfred-like persona**: Dry wit, precise wording, pragmatic, and direct
- **Persistent conversations**: Multiple threads stored locally in JSON format
- **Clean UI**: Dark theme with serif fonts for assistant messages (old-timey feel)
- **Ollama integration**: Works with any Ollama model (default: llama3.2)

## Requirements

- **Node.js** 18+ and npm
- **Ollama** installed and running
- At least one Ollama model downloaded (e.g., `ollama pull llama3.2`)

## Setup

1. Install dependencies:
```bash
npm install
```

2. Ensure Ollama is running:
```bash
# Check if Ollama is running
curl http://localhost:11434/api/tags

# If not, install Ollama from https://ollama.ai
# Then pull a model:
ollama pull llama3.2
```

3. Run in development:
```bash
npm run dev
```

4. Build for production:
```bash
npm run build
npm start
```

## Architecture

- **Main Process** (`src/main/`): Electron main process handling IPC and Ollama communication
- **Renderer Process** (`src/renderer/`): React UI for chat interface
- **Storage**: Conversations stored in `<userData>/deskgent/conversations.json`
- **IPC Channel**: `deskgent:chat` - main chat handler per PRD specification

## System Prompt

Deskgent uses a persistent system prompt that establishes an Alfred-like tone:
- Modernized British valet from early 1900s
- Calm, precise, dry-witted
- Chivalrous but never servile
- Direct, practical advice without sugar-coating

The system prompt is injected on every LLM call.

## Keyboard Shortcuts

- **Cmd+Enter** (macOS) / **Ctrl+Enter** (Windows/Linux): Send message

## Storage Location

Conversations are stored at:
- **macOS**: `~/Library/Application Support/deskgent/conversations.json`
- **Windows**: `%APPDATA%/deskgent/conversations.json`
- **Linux**: `~/.config/deskgent/conversations.json`

## Development

The project uses:
- **Electron** for desktop app framework
- **React + TypeScript** for UI
- **Vite** for build tooling
- **Ollama API** for LLM inference

## License

MIT
