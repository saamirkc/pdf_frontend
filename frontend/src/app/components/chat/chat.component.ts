import {
  AfterViewChecked,
  Component,
  ElementRef,
  Input,
  ViewChild,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MessageComponent } from '../message/message.component';
import { ApiService } from '../../services/api.service';
import { UserService } from '../../services/user.service';
import { ChatMessage } from '../../models/chat-message';

const EXAMPLE_PROMPTS = [
  'Summarize the key points of this document',
  'What are the main skills mentioned in my resume?',
  'List any dates or deadlines mentioned',
  'Explain this in plain language',
];

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [CommonModule, FormsModule, MessageComponent],
  template: `
    <div class="chat-shell">
      <div class="messages" #scrollAnchor>
        @if (messages().length === 0) {
          <div class="empty-state">
            <div class="empty-mark">§</div>
            <h2>Chat with your documents</h2>
            <p>Upload a PDF from the sidebar, then ask anything about its content — the answer is grounded in what you uploaded, not a general guess.</p>
            <div class="examples">
              @for (prompt of examples; track prompt) {
                <button class="example-chip" (click)="useExample(prompt)">{{ prompt }}</button>
              }
            </div>
          </div>
        } @else {
          <div class="message-list">
            @for (msg of messages(); track msg.id) {
              <app-message [message]="msg" (retry)="retry(msg)" />
            }
          </div>
        }
      </div>

      <form class="composer" (ngSubmit)="send()">
        <textarea
          #textarea
          [(ngModel)]="draft"
          name="draft"
          placeholder="Ask something about your documents…"
          rows="1"
          [disabled]="isSending()"
          (keydown)="onKeydown($event)"
          (input)="autoGrow(textarea)"
        ></textarea>
        <button type="submit" [disabled]="!draft.trim() || isSending()" aria-label="Send message">
          @if (isSending()) { <span class="spinner"></span> } @else { ↑ }
        </button>
      </form>
      <div class="composer-hint">Enter to send · Shift+Enter for a new line</div>
    </div>
  `,
  styles: [`
    .chat-shell {
      display: flex;
      flex-direction: column;
      height: 100%;
    }
    .messages {
      flex: 1;
      overflow-y: auto;
      padding: 24px clamp(16px, 4vw, 64px);
    }
    .message-list {
      display: flex;
      flex-direction: column;
      gap: 20px;
      max-width: 760px;
      margin: 0 auto;
    }

    .empty-state {
      max-width: 480px;
      margin: 8vh auto 0;
      text-align: center;
    }
    .empty-mark {
      font-family: var(--font-display);
      font-size: 34px;
      color: var(--brass);
      margin-bottom: 4px;
    }
    .empty-state h2 {
      font-family: var(--font-display);
      font-size: 24px;
      font-weight: 600;
      margin: 0 0 8px;
      color: var(--ink-900);
    }
    .empty-state p {
      color: var(--slate);
      font-size: 14px;
      line-height: 1.6;
      margin: 0 0 20px;
    }
    .examples {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      justify-content: center;
    }
    .example-chip {
      background: var(--white);
      border: 1px solid var(--hairline);
      border-radius: 999px;
      padding: 7px 14px;
      font-size: 12.5px;
      color: var(--ink-900);
      cursor: pointer;
      transition: border-color 0.15s ease, transform 0.1s ease;
    }
    .example-chip:hover {
      border-color: var(--brass);
      transform: translateY(-1px);
    }

    .composer {
      display: flex;
      align-items: flex-end;
      gap: 10px;
      margin: 0 clamp(16px, 4vw, 64px) 4px;
      padding: 10px 12px;
      background: var(--white);
      border: 1px solid var(--hairline);
      border-radius: var(--radius-lg);
      box-shadow: var(--shadow-sm);
      max-width: 760px;
      align-self: center;
      width: calc(100% - clamp(32px, 8vw, 128px));
      margin-left: auto;
      margin-right: auto;
    }
    .composer textarea {
      flex: 1;
      resize: none;
      border: none;
      outline: none;
      font-family: var(--font-body);
      font-size: 14.5px;
      line-height: 1.5;
      max-height: 160px;
      padding: 6px 4px;
      color: var(--ink-900);
      background: transparent;
    }
    .composer textarea::placeholder { color: var(--slate-light); }
    .composer textarea:disabled { color: var(--slate-light); }

    .composer button {
      flex-shrink: 0;
      width: 34px; height: 34px;
      border-radius: 50%;
      border: none;
      background: var(--ink-900);
      color: var(--paper);
      font-size: 15px;
      cursor: pointer;
      display: flex; align-items: center; justify-content: center;
      transition: background 0.15s ease, transform 0.1s ease;
    }
    .composer button:hover:not(:disabled) { background: var(--ink-700); transform: scale(1.04); }
    .composer button:disabled { background: var(--hairline); color: var(--slate-light); cursor: not-allowed; }

    .composer-hint {
      text-align: center;
      font-size: 10.5px;
      color: var(--slate-light);
      margin-bottom: 14px;
    }

    .spinner {
      width: 13px; height: 13px;
      border: 2px solid rgba(251, 250, 247, 0.35);
      border-top-color: var(--paper);
      border-radius: 50%;
      animation: spin 0.7s linear infinite;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
  `],
})
export class ChatComponent implements AfterViewChecked {
  @Input() resetSignal = 0;
  @ViewChild('scrollAnchor') private scrollAnchor?: ElementRef<HTMLDivElement>;

  examples = EXAMPLE_PROMPTS;
  messages = signal<ChatMessage[]>([]);
  draft = '';
  isSending = signal(false);

  private shouldScroll = false;

  constructor(private api: ApiService, private user: UserService) {}

  ngAfterViewChecked(): void {
    if (this.shouldScroll && this.scrollAnchor) {
      this.scrollAnchor.nativeElement.scrollTop = this.scrollAnchor.nativeElement.scrollHeight;
      this.shouldScroll = false;
    }
  }

  useExample(prompt: string): void {
    this.draft = prompt;
    this.send();
  }

  onKeydown(e: KeyboardEvent): void {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      this.send();
    }
  }

  autoGrow(el: HTMLTextAreaElement): void {
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }

  clear(): void {
    this.messages.set([]);
    this.draft = '';
  }

  send(): void {
    const text = this.draft.trim();
    if (!text || this.isSending()) return;

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      text,
      status: 'done',
      timestamp: Date.now(),
    };
    this.messages.update((m) => [...m, userMsg]);
    this.draft = '';
    this.shouldScroll = true;
    this.askBackend();
  }

  retry(failedMsg: ChatMessage): void {
    // Remove the failed assistant bubble, then re-ask using the last user message.
    this.messages.update((m) => m.filter((msg) => msg.id !== failedMsg.id));
    this.askBackend();
  }

  private askBackend(): void {
    const lastUserMessage = [...this.messages()].reverse().find((m) => m.role === 'user');
    if (!lastUserMessage) return;

    const pendingId = crypto.randomUUID();
    const pendingMsg: ChatMessage = {
      id: pendingId,
      role: 'assistant',
      text: '',
      status: 'pending',
      timestamp: Date.now(),
    };
    this.messages.update((m) => [...m, pendingMsg]);
    this.isSending.set(true);
    this.shouldScroll = true;

    this.api.query(lastUserMessage.text, this.user.userId()).subscribe({
      next: (answer) => {
        this.updateMessage(pendingId, { text: answer, status: 'done' });
        this.isSending.set(false);
        this.shouldScroll = true;
      },
      error: (err) => {
        this.updateMessage(pendingId, {
          text: err.message ?? 'Something went wrong answering that.',
          status: 'error',
        });
        this.isSending.set(false);
        this.shouldScroll = true;
      },
    });
  }

  private updateMessage(id: string, patch: Partial<ChatMessage>): void {
    this.messages.update((msgs) => msgs.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  }
}
