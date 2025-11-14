import React, { useState, useEffect, useRef } from 'react';
import './App.css';

interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

interface Thread {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
}

declare global {
  interface Window {
    deskgentAPI: {
      chat: (messages: ChatMessage[]) => Promise<{ content: string }>;
      threads: {
        list: () => Promise<Thread[]>;
        get: (threadId: string) => Promise<Thread | null>;
        create: (title?: string) => Promise<Thread>;
        update: (threadId: string, updates: { title?: string }) => Promise<boolean>;
        delete: (threadId: string) => Promise<boolean>;
        addMessage: (threadId: string, role: 'user' | 'assistant' | 'system', content: string) => Promise<boolean>;
      };
      ollama: {
        check: () => Promise<{ connected: boolean; error?: string }>;
        listModels: () => Promise<string[]>;
        setModel: (model: string) => Promise<{ success: boolean }>;
        getModel: () => Promise<string>;
      };
      system: {
        getDateTime: () => Promise<{
          date: string;
          time: string;
          timezone: string;
          timestamp: number;
          dayOfWeek: string;
        }>;
        getInfo: () => Promise<{
          platform: 'darwin' | 'win32' | 'linux';
          arch: string;
          version: string;
        }>;
      };
    };
  }
}

function App() {
  const [threads, setThreads] = useState<Thread[]>([]);
  const [currentThreadId, setCurrentThreadId] = useState<string | null>(null);
  const [currentThread, setCurrentThread] = useState<Thread | null>(null);
  const [inputMessage, setInputMessage] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [ollamaConnected, setOllamaConnected] = useState<boolean | null>(null);
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [currentModel, setCurrentModel] = useState<string>('llama3.2');
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    checkOllama();
    loadThreads();
  }, []);

  useEffect(() => {
    if (currentThreadId) {
      loadThread(currentThreadId);
    }
  }, [currentThreadId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentThread?.messages, isThinking]);

  const checkOllama = async () => {
    const result = await window.deskgentAPI.ollama.check();
    setOllamaConnected(result.connected);
    if (result.connected) {
      const models = await window.deskgentAPI.ollama.listModels();
      setAvailableModels(models);
      const defaultModel = await window.deskgentAPI.ollama.getModel();
      setCurrentModel(defaultModel);
    }
  };

  const loadThreads = async () => {
    const threadList = await window.deskgentAPI.threads.list();
    setThreads(threadList);
    if (threadList.length > 0 && !currentThreadId) {
      setCurrentThreadId(threadList[0].id);
    }
  };

  const loadThread = async (threadId: string) => {
    const thread = await window.deskgentAPI.threads.get(threadId);
    setCurrentThread(thread);
  };

  const createNewThread = async () => {
    const newThread = await window.deskgentAPI.threads.create();
    await loadThreads();
    setCurrentThreadId(newThread.id);
  };

  const sendMessage = async () => {
    if (!inputMessage.trim() || !currentThreadId || isThinking) return;
    if (ollamaConnected === false) {
      alert('Ollama is not running. Please start Ollama and ensure a model is available.');
      return;
    }

    const message = inputMessage.trim();
    setInputMessage('');
    setIsThinking(true);

    try {
      // Add user message to thread
      await window.deskgentAPI.threads.addMessage(currentThreadId, 'user', message);
      
      // Get updated thread with user message
      const updatedThread = await window.deskgentAPI.threads.get(currentThreadId);
      if (!updatedThread) return;

      // Prepare messages for LLM (excluding system messages from storage)
      const messagesForLLM: ChatMessage[] = updatedThread.messages
        .filter(m => m.role !== 'system')
        .map(m => ({ role: m.role, content: m.content }));

      // Call LLM via deskgent:chat
      const result = await window.deskgentAPI.chat(messagesForLLM);
      
      // Add assistant response to thread
      await window.deskgentAPI.threads.addMessage(currentThreadId, 'assistant', result.content);
      
      // Reload thread and threads list
      await loadThread(currentThreadId);
      await loadThreads();
    } catch (error) {
      console.error('Error:', error);
      const errorMessage = 'I encountered difficulty reaching the local model. Kindly confirm that Ollama is running.';
      await window.deskgentAPI.threads.addMessage(currentThreadId, 'assistant', errorMessage);
      await loadThread(currentThreadId);
    } finally {
      setIsThinking(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      sendMessage();
    }
  };

  // Setup screen if Ollama not connected
  if (ollamaConnected === false) {
    return (
      <div className="app-root">
        <div className="setup-screen">
          <header className="top-bar">
            <div className="title">Deskgent</div>
            <div className="subtitle">A gentleman's agent for your desktop</div>
          </header>
          <main className="setup-content">
            <div className="setup-card">
              <h2>Ollama Setup Required</h2>
              <p>
                Deskgent uses Ollama for local LLM inference. Please ensure Ollama is installed and running.
              </p>
              <ol className="setup-steps">
                <li>Install Ollama from <a href="https://ollama.ai" target="_blank" rel="noopener noreferrer">ollama.ai</a></li>
                <li>Start Ollama on your system</li>
                <li>Run <code>ollama pull llama3.2</code> in your terminal</li>
                <li>Click "Test Connection" below</li>
              </ol>
              <button onClick={checkOllama} className="test-button">
                Test Model Connection
              </button>
            </div>
          </main>
        </div>
      </div>
    );
  }

  return (
    <div className="app-root">
      <header className="top-bar">
        <div className="title">Deskgent</div>
        <div className="subtitle">A gentleman's agent for your desktop</div>
      </header>
      <main className="content">
        <aside className="sidebar">
          <div className="sidebar-header">
            <button onClick={createNewThread} className="new-thread-btn">
              + New Thread
            </button>
          </div>
          <div className="threads-list">
            {threads.map((thread) => (
              <div
                key={thread.id}
                className={`thread-item ${thread.id === currentThreadId ? 'active' : ''}`}
                onClick={() => setCurrentThreadId(thread.id)}
              >
                <div className="thread-title">{thread.title}</div>
                <div className="thread-meta">
                  {new Date(thread.updatedAt).toLocaleDateString()}
                </div>
              </div>
            ))}
          </div>
          {availableModels.length > 0 && (
            <div className="model-selector">
              <div className="model-selector-label">Model</div>
              <select
                value={currentModel}
                onChange={(e) => {
                  window.deskgentAPI.ollama.setModel(e.target.value);
                  setCurrentModel(e.target.value);
                }}
                className="model-select"
              >
                {availableModels.map((model: string) => (
                  <option key={model} value={model}>
                    {model}
                  </option>
                ))}
              </select>
            </div>
          )}
        </aside>
        <section className="chat-pane">
          {currentThread ? (
            <>
              <div className="messages">
                {currentThread.messages
                  .filter(m => m.role !== 'system')
                  .map((msg: ChatMessage, idx: number) => (
                    <div
                      key={idx}
                      className={`message-row ${msg.role === 'user' ? 'user' : 'assistant'}`}
                    >
                      <div className="bubble">
                        {msg.content}
                      </div>
                    </div>
                  ))}
                {isThinking && (
                  <div className="message-row assistant">
                    <div className="bubble muted">
                      "One moment while I gather my thoughts…"
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
              <div className="input-bar">
                <textarea
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Pray, how may I be of service?"
                  rows={3}
                  disabled={isThinking}
                />
                <button
                  onClick={sendMessage}
                  disabled={isThinking || !inputMessage.trim()}
                  className="send-button"
                >
                  Summon Reply
                </button>
              </div>
            </>
          ) : (
            <div className="empty-state">
              <h2>No thread selected</h2>
              <p>Create a new thread to begin</p>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default App;
