import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  chat: {
    sendMessage: (threadId: string, message: string, modelId: string) =>
      ipcRenderer.invoke('chat:send-message', threadId, message, modelId),
    getThreads: () => ipcRenderer.invoke('chat:get-threads'),
    createThread: (name?: string) => ipcRenderer.invoke('chat:create-thread', name),
    getThread: (threadId: string) => ipcRenderer.invoke('chat:get-thread', threadId),
    deleteThread: (threadId: string) => ipcRenderer.invoke('chat:delete-thread', threadId),
  },
  models: {
    list: () => ipcRenderer.invoke('models:list'),
    getCurrent: () => ipcRenderer.invoke('models:get-current'),
    setCurrent: (modelId: string) => ipcRenderer.invoke('models:set-current', modelId),
  },
});

