import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ChatMessage } from '../../models/chat-message';
import { renderMarkdown } from '../../utils/markdown';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-message',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="row" [class.user]="message.role === 'user'" [class.assistant]="message.role === 'assistant'">
      <div class="avatar" [class.user]="message.role === 'user'" [class.assistant]="message.role === 'assistant'">
        {{ message.role === 'user' ? 'U' : 'AI' }}
      </div>

      <div class="bubble-col">
        <div class="bubble" [class.user]="message.role === 'user'" [class.assistant]="message.role === 'assistant'" [class.error]="message.status === 'error'">
          @if (message.status === 'pending') {
            <div class="thinking">
              <span class="dot"></span><span class="dot"></span><span class="dot"></span>
            </div>
          } @else if (message.role === 'assistant') {
            <div class="markdown-body" [innerHTML]="renderedHtml"></div>
          } @else {
            <div class="plain-text">{{ message.text }}</div>
          }
        </div>

        <div class="meta">
          <span class="time">{{ formattedTime() }}</span>
          @if (message.status === 'done' && message.role === 'assistant') {
            <button class="meta-action" (click)="copy()">Copy</button>
          }
          @if (message.status === 'error') {
            <button class="meta-action retry" (click)="retry.emit()">Retry</button>
          }
        </div>
      </div>
    </div>
  `,
  styles: [`
    .row { display: flex; gap: 10px; max-width: 100%; }
    .row.user { flex-direction: row-reverse; }

    .avatar {
      width: 30px; height: 30px; border-radius: 50%;
      display: flex; align-items: center; justify-content: center;
      font-size: 11px; font-weight: 600; flex-shrink: 0;
      font-family: var(--font-mono);
    }
    .avatar.user { background: var(--ink-900); color: var(--paper); }
    .avatar.assistant { background: var(--brass-light); color: var(--ink-900); }

    .bubble-col { display: flex; flex-direction: column; max-width: 72%; }
    .row.user .bubble-col { align-items: flex-end; }
    .row.assistant .bubble-col { align-items: flex-start; }

    .bubble {
      padding: 12px 16px;
      border-radius: var(--radius-lg);
      line-height: 1.55;
      font-size: 14.5px;
      animation: rise 0.2s ease-out;
    }
    .bubble.user {
      background: var(--ink-900);
      color: var(--paper);
      border-bottom-right-radius: 4px;
    }
    .bubble.assistant {
      background: var(--white);
      color: var(--ink-900);
      border: 1px solid var(--hairline);
      border-left: 3px solid var(--brass);
      border-bottom-left-radius: 4px;
    }
    .bubble.error {
      border-left: 3px solid var(--error);
      background: var(--error-bg);
    }

    .plain-text { white-space: pre-wrap; word-break: break-word; }

    .meta {
      display: flex; align-items: center; gap: 10px;
      margin-top: 4px; padding: 0 4px;
    }
    .time {
      font-family: var(--font-mono);
      font-size: 10.5px;
      color: var(--slate-light);
    }
    .meta-action {
      background: none; border: none; cursor: pointer;
      font-size: 11.5px; color: var(--slate);
      padding: 0; font-weight: 500;
    }
    .meta-action:hover { color: var(--brass); text-decoration: underline; }
    .meta-action.retry { color: var(--error); }

    .thinking { display: flex; gap: 4px; padding: 2px 0; }
    .dot {
      width: 6px; height: 6px; border-radius: 50%;
      background: var(--slate-light);
      animation: pulse 1.1s ease-in-out infinite;
    }
    .dot:nth-child(2) { animation-delay: 0.15s; }
    .dot:nth-child(3) { animation-delay: 0.3s; }

    @keyframes pulse {
      0%, 60%, 100% { opacity: 0.3; transform: translateY(0); }
      30% { opacity: 1; transform: translateY(-2px); }
    }
    @keyframes rise {
      from { opacity: 0; transform: translateY(4px); }
      to { opacity: 1; transform: translateY(0); }
    }

    /* --- Markdown content styling --- */
    .markdown-body :first-child { margin-top: 0; }
    .markdown-body :last-child { margin-bottom: 0; }
    .markdown-body h1, .markdown-body h2, .markdown-body h3 {
      font-family: var(--font-display);
      margin: 14px 0 6px;
      line-height: 1.3;
    }
    .markdown-body h1 { font-size: 19px; }
    .markdown-body h2 { font-size: 17px; }
    .markdown-body h3 { font-size: 15px; }
    .markdown-body p { margin: 8px 0; }
    .markdown-body ul, .markdown-body ol { margin: 8px 0; padding-left: 22px; }
    .markdown-body li { margin: 3px 0; }
    .markdown-body a { color: var(--ink-700); text-decoration-color: var(--brass); }
    .markdown-body blockquote {
      margin: 10px 0; padding: 4px 14px;
      border-left: 3px solid var(--hairline);
      color: var(--slate);
    }
    .markdown-body code {
      font-family: var(--font-mono);
      font-size: 13px;
      background: var(--paper-dim);
      padding: 1px 5px;
      border-radius: 4px;
    }
    .markdown-body pre {
      background: var(--ink-900);
      color: #E8E9EC;
      padding: 12px 14px;
      border-radius: var(--radius-sm);
      overflow-x: auto;
      margin: 10px 0;
    }
    .markdown-body pre code {
      background: none;
      padding: 0;
      color: inherit;
      font-size: 12.5px;
      line-height: 1.5;
    }
    .markdown-body table {
      border-collapse: collapse;
      margin: 10px 0;
      font-size: 13px;
    }
    .markdown-body th, .markdown-body td {
      border: 1px solid var(--hairline);
      padding: 6px 10px;
      text-align: left;
    }
    .markdown-body th { background: var(--paper-dim); }
  `],
})
export class MessageComponent {
  @Input({ required: true }) message!: ChatMessage;
  @Output() retry = new EventEmitter<void>();

  constructor(private toast: ToastService) {}

  // Recomputed each change-detection pass rather than memoized, since the
  // same component instance is reused as a message's status/text updates
  // (pending -> done) and a signal-based computed() wouldn't see that.
  get renderedHtml(): string {
    return renderMarkdown(this.message?.text ?? '');
  }

  formattedTime(): string {
    return new Date(this.message.timestamp).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  copy(): void {
    navigator.clipboard.writeText(this.message.text).then(() => {
      this.toast.success('Copied to clipboard.');
    });
  }
}
