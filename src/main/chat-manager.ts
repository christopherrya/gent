import * as fs from 'fs';
import * as path from 'path';
import { Message } from './model-provider';

export interface ChatThread {
  id: string;
  name: string;
  messages: Message[];
  createdAt: number;
  updatedAt: number;
}

export class ChatManager {
  private storagePath: string;
  private threads: Map<string, ChatThread> = new Map();

  constructor() {
    const userDataPath = path.join(process.env.HOME || process.env.USERPROFILE || '', '.gent');
    this.storagePath = path.join(userDataPath, 'threads.json');

    // Ensure directory exists
    const dir = path.dirname(this.storagePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    this.loadThreads();
  }

  private loadThreads(): void {
    try {
      if (fs.existsSync(this.storagePath)) {
        const data = fs.readFileSync(this.storagePath, 'utf-8');
        const threads = JSON.parse(data) as ChatThread[];
        threads.forEach((thread) => {
          this.threads.set(thread.id, thread);
        });
      }
    } catch (error) {
      console.error('Error loading threads:', error);
    }
  }

  private saveThreads(): void {
    try {
      const threads = Array.from(this.threads.values());
      fs.writeFileSync(this.storagePath, JSON.stringify(threads, null, 2), 'utf-8');
    } catch (error) {
      console.error('Error saving threads:', error);
    }
  }

  createThread(name?: string): ChatThread {
    const id = `thread_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const thread: ChatThread = {
      id,
      name: name || `Chat ${this.threads.size + 1}`,
      messages: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    this.threads.set(id, thread);
    this.saveThreads();
    return thread;
  }

  getThread(threadId: string): ChatThread | null {
    return this.threads.get(threadId) || null;
  }

  getAllThreads(): ChatThread[] {
    return Array.from(this.threads.values()).sort((a, b) => b.updatedAt - a.updatedAt);
  }

  addMessage(threadId: string, role: 'user' | 'assistant' | 'system', content: string): void {
    const thread = this.threads.get(threadId);
    if (!thread) {
      throw new Error(`Thread ${threadId} not found`);
    }

    const message: Message = {
      role,
      content,
      timestamp: Date.now(),
    };

    thread.messages.push(message);
    thread.updatedAt = Date.now();
    this.saveThreads();
  }

  getThreadHistory(threadId: string): Message[] {
    const thread = this.threads.get(threadId);
    return thread ? thread.messages : [];
  }

  deleteThread(threadId: string): boolean {
    const deleted = this.threads.delete(threadId);
    if (deleted) {
      this.saveThreads();
    }
    return deleted;
  }
}

