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
    gentAPI: {
      chat: (messages: ChatMessage[], modelId?: string) => Promise<{ content: string }>;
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
      models: {
        list: () => Promise<Array<{
          id: string;
          name: string;
          provider: 'ollama' | 'mlx';
          available: boolean;
          downloads?: number;
          likes?: number;
        }>>;
        setCurrent: (modelId: string) => Promise<{ success: boolean; error?: string }>;
        getCurrent: () => Promise<{
          id: string;
          name: string;
          provider: 'ollama' | 'mlx';
          available: boolean;
        } | null>;
        checkProviders: () => Promise<{
          ollama: { available: boolean; error?: string };
          mlx: { available: boolean; error?: string };
        }>;
      };
    };
  }
}

interface UnifiedModel {
  id: string;
  name: string;
  provider: 'ollama' | 'mlx';
  available: boolean;
  downloads?: number;
  likes?: number;
}

function App() {
  const [threads, setThreads] = useState<Thread[]>([]);
  const [currentThreadId, setCurrentThreadId] = useState<string | null>(null);
  const [currentThread, setCurrentThread] = useState<Thread | null>(null);
  const [inputMessage, setInputMessage] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [providersStatus, setProvidersStatus] = useState<{
    ollama: { available: boolean; error?: string };
    mlx: { available: boolean; error?: string };
  } | null>(null);
  const [availableModels, setAvailableModels] = useState<UnifiedModel[]>([]);
  const [currentModel, setCurrentModel] = useState<UnifiedModel | null>(null);
  const [chatSearch, setChatSearch] = useState('');
  const [showModelDropdown, setShowModelDropdown] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    checkProviders();
    loadModels();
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

  const checkProviders = async () => {
    const status = await window.gentAPI.models.checkProviders();
    setProvidersStatus(status);
  };

  const loadModels = async () => {
    const models = await window.gentAPI.models.list();
    setAvailableModels(models);
    
    // Get current model or set default
    const current = await window.gentAPI.models.getCurrent();
    if (current) {
      setCurrentModel(current);
    } else if (models.length > 0) {
      // Set first available model as default
      const firstAvailable = models.find(m => m.available) || models[0];
      await window.gentAPI.models.setCurrent(firstAvailable.id);
      setCurrentModel(firstAvailable);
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

  const formatNumber = (num: number): string => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  const sendMessage = async () => {
    if (!inputMessage.trim() || !currentThreadId || isThinking) return;
    if (!currentModel || !currentModel.available) {
      alert('No model selected or model provider not available. Please select an available model.');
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

      // Call LLM via deskgent:chat with current model
      const modelId = currentModel?.id;
      const result = await window.gentAPI.chat(messagesForLLM, modelId);
      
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

  // Setup screen if no providers available
  const hasAnyProvider = providersStatus && (providersStatus.ollama.available || providersStatus.mlx.available);
  if (providersStatus && !hasAnyProvider) {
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
              <h2>Model Provider Setup Required</h2>
              <p>
                Gent requires either Ollama or MLX for local LLM inference. Please set up at least one provider.
              </p>
              
              <div className="provider-setup">
                <div className="provider-option">
                  <h3>Ollama</h3>
                  <p>Status: {providersStatus?.ollama.available ? '✅ Available' : '❌ Not Available'}</p>
                  {!providersStatus?.ollama.available && (
                    <ol className="setup-steps">
                      <li>Install Ollama from <a href="https://ollama.ai" target="_blank" rel="noopener noreferrer">ollama.ai</a></li>
                      <li>Start Ollama on your system</li>
                      <li>Run <code>ollama pull llama3.2</code> in your terminal</li>
                    </ol>
                  )}
                </div>
                
                <div className="provider-option">
                  <h3>MLX</h3>
                  <p>Status: {providersStatus?.mlx.available ? '✅ Available' : '❌ Not Available'}</p>
                  {!providersStatus?.mlx.available && (
                    <ol className="setup-steps">
                      <li>Install Python 3.8+</li>
                      <li>Run <code>pip install mlx mlx-lm</code></li>
                      <li>Models will download automatically on first use</li>
                    </ol>
                  )}
                </div>
              </div>
              
              <button onClick={async () => { await checkProviders(); await loadModels(); }} className="test-button">
                Check Providers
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
            <span>{currentModel ? `${currentModel.name} (${currentModel.provider})` : 'Select Model'}</span>
            <span className="dropdown-arrow">▼</span>
            {showModelDropdown && availableModels.length > 0 && (
              <div className="model-dropdown">
                <div className="model-dropdown-header">Ollama Models</div>
                {availableModels.filter(m => m.provider === 'ollama').map((model) => (
                  <div
                    key={model.id}
                    className={`model-option ${model.id === currentModel?.id ? 'active' : ''} ${!model.available ? 'unavailable' : ''}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (model.available) {
                        window.gentAPI.models.setCurrent(model.id);
                        setCurrentModel(model);
                        setShowModelDropdown(false);
                      }
                    }}
                  >
                    <span className="model-name">{model.name}</span>
                    <span className="model-badge ollama">Ollama</span>
                  </div>
                ))}
                <div className="model-dropdown-header">MLX Models</div>
                {availableModels.filter(m => m.provider === 'mlx').map((model) => (
                  <div
                    key={model.id}
                    className={`model-option ${model.id === currentModel?.id ? 'active' : ''} ${!model.available ? 'unavailable' : ''}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (model.available) {
                        window.gentAPI.models.setCurrent(model.id);
                        setCurrentModel(model);
                        setShowModelDropdown(false);
                      }
                    }}
                  >
                    <div className="model-info">
                      <span className="model-name">{model.name}</span>
                      <div className="model-meta">
                        {model.downloads && <span className="model-stat">⬇ {formatNumber(model.downloads)}</span>}
                        {model.likes && <span className="model-stat">❤ {model.likes}</span>}
                      </div>
                    </div>
                    <span className="model-badge mlx">MLX</span>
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
                <h1 className="greeting-title">Hi</h1>
                <p className="greeting-subtitle">How can I help?</p>
              </div>
              <div className="background-icons">
                <div className="bg-icon">📁</div>
                <div className="bg-icon">📄</div>
                <div className="bg-icon">📄</div>
                <div className="bg-icon">📄</div>
                <div className="bg-icon">📄</div>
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
