import * as fs from 'fs';
import * as path from 'path';
import { app } from 'electron';

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface ChatThread {
  id: string;
  title: string;
  createdAt: string; // ISO 8601 string
  updatedAt: string; // ISO 8601 string
  messages: ChatMessage[];
}

export interface ConversationsData {
  threads: ChatThread[];
}

export class Storage {
  private storagePath: string;

  constructor() {
    const userDataPath = app.getPath('userData');
    const deskgentDir = path.join(userDataPath, 'deskgent');
    this.storagePath = path.join(deskgentDir, 'conversations.json');

    // Ensure directory exists
    if (!fs.existsSync(deskgentDir)) {
      fs.mkdirSync(deskgentDir, { recursive: true });
    }
  }

  loadConversations(): ConversationsData {
    try {
      if (fs.existsSync(this.storagePath)) {
        const data = fs.readFileSync(this.storagePath, 'utf-8');
        return JSON.parse(data) as ConversationsData;
      }
    } catch (error) {
      console.error('Error loading conversations:', error);
    }
    return { threads: [] };
  }

  saveConversations(data: ConversationsData): void {
    try {
      fs.writeFileSync(this.storagePath, JSON.stringify(data, null, 2), 'utf-8');
    } catch (error) {
      console.error('Error saving conversations:', error);
    }
  }

  getAllThreads(): ChatThread[] {
    const data = this.loadConversations();
    return data.threads.sort((a, b) => 
      new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  }

  getThread(threadId: string): ChatThread | null {
    const data = this.loadConversations();
    return data.threads.find(t => t.id === threadId) || null;
  }

  createThread(title?: string): ChatThread {
    const data = this.loadConversations();
    const now = new Date().toISOString();
    const thread: ChatThread = {
      id: this.generateId(),
      title: title || `Thread ${data.threads.length + 1}`,
      createdAt: now,
      updatedAt: now,
      messages: [],
    };
    data.threads.push(thread);
    this.saveConversations(data);
    return thread;
  }

  updateThread(threadId: string, updates: Partial<ChatThread>): boolean {
    const data = this.loadConversations();
    const thread = data.threads.find(t => t.id === threadId);
    if (!thread) return false;

    Object.assign(thread, updates);
    thread.updatedAt = new Date().toISOString();
    this.saveConversations(data);
    return true;
  }

  addMessage(threadId: string, role: 'user' | 'assistant' | 'system', content: string): boolean {
    const data = this.loadConversations();
    const thread = data.threads.find(t => t.id === threadId);
    if (!thread) return false;

    thread.messages.push({ role, content });
    thread.updatedAt = new Date().toISOString();
    this.saveConversations(data);
    return true;
  }

  deleteThread(threadId: string): boolean {
    const data = this.loadConversations();
    const index = data.threads.findIndex(t => t.id === threadId);
    if (index === -1) return false;

    data.threads.splice(index, 1);
    this.saveConversations(data);
    return true;
  }

  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}

