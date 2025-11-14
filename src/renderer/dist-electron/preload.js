"use strict";
const electron = require("electron");
electron.contextBridge.exposeInMainWorld("gentAPI", {
  chat: (messages, modelId) => electron.ipcRenderer.invoke("deskgent:chat", messages, modelId),
  threads: {
    list: () => electron.ipcRenderer.invoke("deskgent:threads:list"),
    get: (threadId) => electron.ipcRenderer.invoke("deskgent:threads:get", threadId),
    create: (title) => electron.ipcRenderer.invoke("deskgent:threads:create", title),
    update: (threadId, updates) => electron.ipcRenderer.invoke("deskgent:threads:update", threadId, updates),
    delete: (threadId) => electron.ipcRenderer.invoke("deskgent:threads:delete", threadId),
    addMessage: (threadId, role, content) => electron.ipcRenderer.invoke("deskgent:threads:add-message", threadId, role, content)
  },
  ollama: {
    check: () => electron.ipcRenderer.invoke("deskgent:ollama:check"),
    listModels: () => electron.ipcRenderer.invoke("deskgent:ollama:models"),
    setModel: (model) => electron.ipcRenderer.invoke("deskgent:ollama:set-model", model),
    getModel: () => electron.ipcRenderer.invoke("deskgent:ollama:get-model")
  },
  system: {
    getDateTime: () => electron.ipcRenderer.invoke("deskgent:system:datetime"),
    getInfo: () => electron.ipcRenderer.invoke("deskgent:system:info")
  },
  models: {
    list: () => electron.ipcRenderer.invoke("deskgent:models:list"),
    setCurrent: (modelId) => electron.ipcRenderer.invoke("deskgent:models:set-current", modelId),
    getCurrent: () => electron.ipcRenderer.invoke("deskgent:models:get-current"),
    checkProviders: () => electron.ipcRenderer.invoke("deskgent:models:check-providers")
  }
});
