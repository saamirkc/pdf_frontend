import { Injectable, signal } from '@angular/core';

const STORAGE_KEY = 'rag-chat.userId';

/**
 * Placeholder user context. There is no auth system yet — this just keeps
 * a single userId consistent across upload and chat calls, matching what
 * the backend's userId query param expects. Persisted to localStorage only
 * for convenience across page reloads, not as a security boundary.
 */
@Injectable({ providedIn: 'root' })
export class UserService {
  readonly userId = signal<string>(this.loadInitial());

  private loadInitial(): string {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored && stored.trim()) return stored;
    const generated = `user-${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem(STORAGE_KEY, generated);
    return generated;
  }

  setUserId(value: string): void {
    const trimmed = value.trim();
    if (!trimmed) return;
    this.userId.set(trimmed);
    localStorage.setItem(STORAGE_KEY, trimmed);
  }
}
