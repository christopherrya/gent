import { app, BrowserWindow, ipcMain } from 'electron';
import * as path from 'path';
import { Storage, ChatMessage } from './storage';
import { OllamaService } from './ollama-service';
import { SystemInfoService } from './system-info';
import { ModelProvider } from './model-provider';

let mainWindow: BrowserWindow | null = null;
const storage = new Storage();
const ollamaService = new OllamaService();
const systemInfo = new SystemInfoService();
const modelProvider = new ModelProvider();

function createWindow(): void {
  const iconPath = path.join(__dirname, '../renderer/logo.svg');
  
  mainWindow = new BrowserWindow({
    width: 1100,
    height: 720,
    title: 'Gent',
    icon: iconPath, // Window icon (will fallback to default if SVG not supported)
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;
  
  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
}).catch((error) => {
  console.error('Failed to initialize app:', error);
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// IPC Handlers per PRD specification

// Main chat handler: "deskgent:chat"
ipcMain.handle('deskgent:chat', async (_event, messages: ChatMessage[], modelId?: string) => {
  try {
    // Use unified model provider
    const model = modelProvider.getCurrentModel();
    const targetModelId = modelId || (model ? model.id : 'ollama:llama3.2');
    
    const response = await modelProvider.chat(messages, targetModelId);
    return { content: response };
  } catch (error) {
    console.error('Error in deskgent:chat:', error);
    return {
      content: 'I encountered difficulty reaching the local model. Kindly confirm that the model provider is available.',
    };
  }
});

// Thread management
ipcMain.handle('deskgent:threads:list', async () => {
  return storage.getAllThreads();
});

ipcMain.handle('deskgent:threads:get', async (_event, threadId: string) => {
  return storage.getThread(threadId);
});

ipcMain.handle('deskgent:threads:create', async (_event, title?: string) => {
  return storage.createThread(title);
});

ipcMain.handle('deskgent:threads:update', async (_event, threadId: string, updates: { title?: string }) => {
  return storage.updateThread(threadId, updates);
});

ipcMain.handle('deskgent:threads:delete', async (_event, threadId: string) => {
  return storage.deleteThread(threadId);
});

ipcMain.handle('deskgent:threads:add-message', async (_event, threadId: string, role: 'user' | 'assistant' | 'system', content: string) => {
  return storage.addMessage(threadId, role, content);
});

// Ollama connection check and model management
ipcMain.handle('deskgent:ollama:check', async () => {
  return ollamaService.checkConnection();
});

ipcMain.handle('deskgent:ollama:models', async () => {
  return ollamaService.listModels();
});

ipcMain.handle('deskgent:ollama:set-model', async (_event, model: string) => {
  ollamaService.setDefaultModel(model);
  return { success: true };
});

ipcMain.handle('deskgent:ollama:get-model', async () => {
  return ollamaService.getDefaultModel();
});

// Unified model provider handlers
ipcMain.handle('deskgent:models:list', async () => {
  return modelProvider.listAllModels();
});

ipcMain.handle('deskgent:models:set-current', async (_event, modelId: string) => {
  const models = await modelProvider.listAllModels();
  const model = models.find((m) => m.id === modelId);
  if (model) {
    modelProvider.setCurrentModel(model);
    return { success: true };
  }
  return { success: false, error: 'Model not found' };
});

ipcMain.handle('deskgent:models:get-current', async () => {
  return modelProvider.getCurrentModel();
});

ipcMain.handle('deskgent:models:check-providers', async () => {
  return modelProvider.checkProviders();
});

// Secure system information access
// Following hyperlink.ai security model: minimal, read-only, sanitized
ipcMain.handle('deskgent:system:datetime', async () => {
  return systemInfo.getDateTime();
});

ipcMain.handle('deskgent:system:info', async () => {
  return systemInfo.getSystemInfo();
});
