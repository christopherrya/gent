import React, { useState, useEffect } from 'react';
import './App.css';

interface Message {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp?: number;
}

interface Thread {
  id: string;
  name: string;
  messages: Message[];
  createdAt: number;
  updatedAt: number;
}

interface ModelConfig {
  id: string;
  name: string;
  provider: 'mlx' | 'ollama';
  format: 'mlx' | 'gguf' | 'other';
  downloads?: number;
  likes?: number;
}

declare global {
  interface Window {
    electronAPI: {
      chat: {
        sendMessage: (threadId: string, message: string, modelId: string) => Promise<{ success: boolean; response?: string; error?: string }>;
        getThreads: () => Promise<Thread[]>;
        createThread: (name?: string) => Promise<Thread>;
        getThread: (threadId: string) => Promise<Thread | null>;
        deleteThread: (threadId: string) => Promise<boolean>;
      };
      models: {
        list: () => Promise<ModelConfig[]>;
        getCurrent: () => Promise<ModelConfig | null>;
        setCurrent: (modelId: string) => Promise<boolean>;
      };
    };
  }
}

function App() {
  const [threads, setThreads] = useState<Thread[]>([]);
  const [currentThreadId, setCurrentThreadId] = useState<string | null>(null);
  const [currentThread, setCurrentThread] = useState<Thread | null>(null);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [models, setModels] = useState<ModelConfig[]>([]);
  const [currentModel, setCurrentModel] = useState<ModelConfig | null>(null);

  useEffect(() => {
    loadThreads();
    loadModels();
  }, []);

  useEffect(() => {
    if (currentThreadId) {
      loadThread(currentThreadId);
    }
  }, [currentThreadId]);

  const loadThreads = async () => {
    const threadList = await window.electronAPI.chat.getThreads();
    setThreads(threadList);
    if (threadList.length > 0 && !currentThreadId) {
      setCurrentThreadId(threadList[0].id);
    }
  };

  const loadThread = async (threadId: string) => {
    const thread = await window.electronAPI.chat.getThread(threadId);
    setCurrentThread(thread);
  };

  const loadModels = async () => {
    const modelList = await window.electronAPI.models.list();
    setModels(modelList);
    const current = await window.electronAPI.models.getCurrent();
    setCurrentModel(current);
  };

  const createNewThread = async () => {
    const newThread = await window.electronAPI.chat.createThread();
    setThreads([newThread, ...threads]);
    setCurrentThreadId(newThread.id);
  };

  const sendMessage = async () => {
    if (!inputMessage.trim() || !currentThreadId || !currentModel) return;

    const message = inputMessage.trim();
    setInputMessage('');
    setIsLoading(true);

    try {
      const result = await window.electronAPI.chat.sendMessage(
        currentThreadId,
        message,
        currentModel.id
      );

      if (result.success) {
        await loadThread(currentThreadId);
        await loadThreads();
      } else {
        console.error('Error sending message:', result.error);
        alert(`Error: ${result.error}`);
      }
    } catch (error) {
      console.error('Error:', error);
      alert(`Error sending message: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  const selectModel = async (modelId: string) => {
    const success = await window.electronAPI.models.setCurrent(modelId);
    if (success) {
      await loadModels();
    }
  };

  return (
    <div className="app">
      <div className="sidebar">
        <div className="sidebar-header">
          <h1>GENT</h1>
          <button onClick={createNewThread} className="new-thread-btn">
            + New Chat
          </button>
        </div>
        <div className="threads-list">
          {threads.map((thread) => (
            <div
              key={thread.id}
              className={`thread-item ${thread.id === currentThreadId ? 'active' : ''}`}
              onClick={() => setCurrentThreadId(thread.id)}
            >
              <div className="thread-name">{thread.name}</div>
              <div className="thread-meta">
                {thread.messages.length} messages
              </div>
            </div>
          ))}
        </div>
        <div className="model-selector">
          <div className="model-selector-label">Model</div>
          <select
            value={currentModel?.id || ''}
            onChange={(e) => selectModel(e.target.value)}
            className="model-select"
          >
            {models.map((model) => (
              <option key={model.id} value={model.id}>
                {model.name} ({model.provider})
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="main-content">
        {currentThread ? (
          <>
            <div className="chat-header">
              <h2>{currentThread.name}</h2>
            </div>
            <div className="messages-container">
              {currentThread.messages.map((msg, idx) => (
                <div key={idx} className={`message ${msg.role}`}>
                  <div className="message-role">{msg.role}</div>
                  <div className="message-content">{msg.content}</div>
                </div>
              ))}
              {isLoading && (
                <div className="message assistant">
                  <div className="message-role">assistant</div>
                  <div className="message-content">Thinking...</div>
                </div>
              )}
            </div>
            <div className="input-container">
              <textarea
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage();
                  }
                }}
                placeholder="Type your message..."
                className="message-input"
                rows={3}
                disabled={isLoading}
              />
              <button
                onClick={sendMessage}
                disabled={isLoading || !inputMessage.trim()}
                className="send-button"
              >
                Send
              </button>
            </div>
          </>
        ) : (
          <div className="empty-state">
            <h2>No chat selected</h2>
            <p>Create a new chat to get started</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;

