import { contextBridge, ipcRenderer } from 'electron';

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

contextBridge.exposeInMainWorld('gentAPI', {
  chat: (messages: ChatMessage[], modelId?: string) => 
    ipcRenderer.invoke('deskgent:chat', messages, modelId),
  
  threads: {
    list: () => ipcRenderer.invoke('deskgent:threads:list'),
    get: (threadId: string) => ipcRenderer.invoke('deskgent:threads:get', threadId),
    create: (title?: string) => ipcRenderer.invoke('deskgent:threads:create', title),
    update: (threadId: string, updates: { title?: string }) => 
      ipcRenderer.invoke('deskgent:threads:update', threadId, updates),
    delete: (threadId: string) => ipcRenderer.invoke('deskgent:threads:delete', threadId),
    addMessage: (threadId: string, role: 'user' | 'assistant' | 'system', content: string) =>
      ipcRenderer.invoke('deskgent:threads:add-message', threadId, role, content),
  },
  
  ollama: {
    check: () => ipcRenderer.invoke('deskgent:ollama:check'),
    listModels: () => ipcRenderer.invoke('deskgent:ollama:models'),
    setModel: (model: string) => ipcRenderer.invoke('deskgent:ollama:set-model', model),
    getModel: () => ipcRenderer.invoke('deskgent:ollama:get-model'),
  },
  
  system: {
    getDateTime: () => ipcRenderer.invoke('deskgent:system:datetime'),
    getInfo: () => ipcRenderer.invoke('deskgent:system:info'),
  },
  
  models: {
    list: () => ipcRenderer.invoke('deskgent:models:list'),
    setCurrent: (modelId: string) => ipcRenderer.invoke('deskgent:models:set-current', modelId),
    getCurrent: () => ipcRenderer.invoke('deskgent:models:get-current'),
    checkProviders: () => ipcRenderer.invoke('deskgent:models:check-providers'),
  },
});
