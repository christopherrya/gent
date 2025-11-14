import React, { useState, useEffect, useRef } from 'react';
import './App.css';
import { SparklesCore } from './components/ui/sparkles';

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
    gentAPI: {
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
  const [chatSearch, setChatSearch] = useState('');
  const [showModelDropdown, setShowModelDropdown] = useState(false);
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

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest('.model-selector-top')) {
        setShowModelDropdown(false);
      }
    };

    if (showModelDropdown) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showModelDropdown]);

  const checkOllama = async () => {
      const result = await window.gentAPI.ollama.check();
    setOllamaConnected(result.connected);
    if (result.connected) {
      const models = await window.gentAPI.ollama.listModels();
      setAvailableModels(models);
      const defaultModel = await window.gentAPI.ollama.getModel();
      setCurrentModel(defaultModel);
    }
  };

  const loadThreads = async () => {
    const threadList = await window.gentAPI.threads.list();
    setThreads(threadList);
    if (threadList.length > 0 && !currentThreadId) {
      setCurrentThreadId(threadList[0].id);
    }
  };

  const loadThread = async (threadId: string) => {
    const thread = await window.gentAPI.threads.get(threadId);
    setCurrentThread(thread);
  };

  const createNewThread = async () => {
    const newThread = await window.gentAPI.threads.create();
    await loadThreads();
    setCurrentThreadId(newThread.id);
  };

  const sendMessage = async () => {
    if (!inputMessage.trim() || isThinking) return;
    if (ollamaConnected === false) {
      alert('Ollama is not running. Please start Ollama and ensure a model is available.');
      return;
    }

    let threadId = currentThreadId;
    if (!threadId) {
      const newThread = await window.gentAPI.threads.create();
      threadId = newThread.id;
      setCurrentThreadId(threadId);
      await loadThreads();
    }

    const message = inputMessage.trim();
    setInputMessage('');
    setIsThinking(true);

    try {
      // Add user message to thread
      await window.gentAPI.threads.addMessage(threadId, 'user', message);
      
      // Get updated thread with user message
      const updatedThread = await window.gentAPI.threads.get(threadId);
      if (!updatedThread) return;

      // Prepare messages for LLM (excluding system messages from storage)
      const messagesForLLM: ChatMessage[] = updatedThread.messages
        .filter(m => m.role !== 'system')
        .map(m => ({ role: m.role, content: m.content }));

      // Call LLM via deskgent:chat
      const result = await window.gentAPI.chat(messagesForLLM);
      
      // Add assistant response to thread
      await window.gentAPI.threads.addMessage(threadId, 'assistant', result.content);
      
      // Reload thread and threads list
      await loadThread(threadId);
      await loadThreads();
    } catch (error) {
      console.error('Error:', error);
      const errorMessage = 'I encountered difficulty reaching the local model. Kindly confirm that Ollama is running.';
      if (threadId) {
        await window.gentAPI.threads.addMessage(threadId, 'assistant', errorMessage);
        await loadThread(threadId);
      }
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

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputMessage(e.target.value);
    // Auto-resize textarea
    const textarea = e.target;
    textarea.style.height = 'auto';
    textarea.style.height = `${Math.min(textarea.scrollHeight, 120)}px`;
  };

  // Setup screen if Ollama not connected
  if (ollamaConnected === false) {
    return (
      <div className="app-root">
        <div className="setup-screen">
          <header className="top-bar">
            <div className="logo-container">
              <img src="./logo.svg" alt="Gent" className="logo" />
              <div>
                <div className="title">Gent</div>
                <div className="subtitle">A gentleman's agent for your desktop</div>
              </div>
            </div>
          </header>
          <main className="setup-content">
            <div className="setup-card">
              <h2>Ollama Setup Required</h2>
              <p>
                Gent uses Ollama for local LLM inference. Please ensure Ollama is installed and running.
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

  const filteredThreads = threads.filter(thread =>
    thread.title.toLowerCase().includes(chatSearch.toLowerCase())
  );

  return (
    <div className="app-root">
      <header className="top-bar">
        <div className="top-bar-left"></div>
        <div className="top-bar-center">
          <div className="model-selector-top" onClick={() => setShowModelDropdown(!showModelDropdown)}>
            <span>{currentModel || 'Default Model'}</span>
            <span className="dropdown-arrow">▼</span>
            {showModelDropdown && availableModels.length > 0 && (
              <div className="model-dropdown">
                {availableModels.map((model: string) => (
                  <div
                    key={model}
                    className={`model-option ${model === currentModel ? 'active' : ''}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      window.gentAPI.ollama.setModel(model);
                      setCurrentModel(model);
                      setShowModelDropdown(false);
                    }}
                  >
                    {model}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="top-bar-right">
          <button className="icon-button">⚙️</button>
          <button className="icon-button">⬇</button>
        </div>
      </header>
      <main className="content">
        <aside className="sidebar">
          <div className="sidebar-section">
            <button onClick={createNewThread} className="new-chat-btn">
              <span className="icon">✏️</span>
              New Chat
            </button>
          </div>
          
          <div className="sidebar-section">
            <div className="section-header">
              <span className="section-title">Chats</span>
              <button className="icon-button-small">⋯</button>
            </div>
            <input
              type="text"
              className="chat-search"
              placeholder="What can you tell me about..."
              value={chatSearch}
              onChange={(e) => setChatSearch(e.target.value)}
            />
            <div className="threads-list">
              {filteredThreads.map((thread) => (
                <div
                  key={thread.id}
                  className={`thread-item ${thread.id === currentThreadId ? 'active' : ''}`}
                  onClick={() => setCurrentThreadId(thread.id)}
                >
                  <div className="thread-title">{thread.title}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="sidebar-section">
            <div className="indexed-info">
              <span>Indexed 24 minutes ago</span>
            </div>
            <button className="manage-sources-btn">Manage Sources</button>
          </div>

          <div className="sidebar-nav">
            <button className="nav-item">
              <span className="nav-icon">⊞</span>
              <span>My Models</span>
            </button>
            <button className="nav-item">
              <span className="nav-icon">🌐</span>
              <span>Discover Models</span>
            </button>
            <button className="nav-item">
              <span className="nav-icon">?</span>
              <span>Help</span>
            </button>
            <button className="nav-item">
              <span className="nav-icon">⚙️</span>
              <span>Settings</span>
            </button>
          </div>

          <div className="sidebar-footer">
            <span className="app-version">Gent: 1.0.0</span>
            <span className="app-logo">⚡</span>
          </div>
        </aside>
        <section className="chat-pane">
          {currentThread && currentThread.messages.filter(m => m.role !== 'system').length > 0 ? (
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
                    One moment while I gather my thoughts…
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          ) : (
            <div className="empty-state">
              <div className="greeting">
                <h1 className="greeting-title">Gent</h1>
                <div className="sparkles-wrapper">
                  <SparklesCore
                    id="tsparticles-gent"
                    background="transparent"
                    minSize={0.4}
                    maxSize={1}
                    particleDensity={1200}
                    className="w-full h-full"
                    particleColor="#FFFFFF"
                    speed={4}
                  />
                  <div className="sparkles-gradient-mask"></div>
                </div>
              </div>
            </div>
          )}
          <div className="input-bar">
            <div className="input-container">
              <span className="input-prefix">@ Add File/Folder</span>
              <textarea
                value={inputMessage}
                onChange={handleInputChange}
                onKeyDown={handleKeyDown}
                placeholder="Search Gent any files or info..."
                rows={1}
                disabled={isThinking}
                className="chat-input"
              />
            </div>
            <div className="input-actions">
              <div className="source-dropdown">
                <span className="source-label">Source</span>
                <span className="dropdown-arrow">▼</span>
              </div>
              <button
                onClick={sendMessage}
                disabled={isThinking || !inputMessage.trim()}
                className="send-button"
              >
                ✈️
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;
