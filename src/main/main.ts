import { app, BrowserWindow, ipcMain } from 'electron';
import * as path from 'path';
import { ModelProvider } from './model-provider';
import { ChatManager } from './chat-manager';

let mainWindow: BrowserWindow | null = null;
const modelProvider = new ModelProvider();
const chatManager = new ChatManager();

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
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

// IPC Handlers
ipcMain.handle('chat:send-message', async (_event, threadId: string, message: string, modelId: string) => {
  try {
    const response = await modelProvider.generateResponse(modelId, message, chatManager.getThreadHistory(threadId));
    chatManager.addMessage(threadId, 'user', message);
    chatManager.addMessage(threadId, 'assistant', response);
    return { success: true, response };
  } catch (error) {
    console.error('Error sending message:', error);
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
});

ipcMain.handle('chat:get-threads', async () => {
  return chatManager.getAllThreads();
});

ipcMain.handle('chat:create-thread', async (_event, name?: string) => {
  return chatManager.createThread(name);
});

ipcMain.handle('chat:get-thread', async (_event, threadId: string) => {
  return chatManager.getThread(threadId);
});

ipcMain.handle('chat:delete-thread', async (_event, threadId: string) => {
  return chatManager.deleteThread(threadId);
});

ipcMain.handle('models:list', async () => {
  return modelProvider.listAvailableModels();
});

ipcMain.handle('models:get-current', async () => {
  return modelProvider.getCurrentModel();
});

ipcMain.handle('models:set-current', async (_event, modelId: string) => {
  return modelProvider.setCurrentModel(modelId);
});

