import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-toast-stack',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="stack" role="status" aria-live="polite">
      @for (toast of toastService.toasts(); track toast.id) {
        <div class="toast" [class]="toast.kind">
          <span class="icon" aria-hidden="true">
            @switch (toast.kind) {
              @case ('success') { ✓ }
              @case ('error') { ✕ }
              @default { ⓘ }
            }
          </span>
          <span class="text">{{ toast.text }}</span>
          <button class="dismiss" (click)="toastService.dismiss(toast.id)" aria-label="Dismiss notification">✕</button>
        </div>
      }
    </div>
  `,
  styles: [`
    .stack {
      position: fixed;
      bottom: 20px;
      right: 20px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      z-index: 1000;
      max-width: 360px;
    }
    .toast {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      padding: 12px 14px;
      border-radius: var(--radius-md);
      background: var(--white);
      box-shadow: var(--shadow-lg);
      border: 1px solid var(--hairline);
      font-size: 13.5px;
      line-height: 1.45;
      animation: slide-in 0.22s ease-out;
    }
    .toast.success { border-left: 3px solid var(--success); }
    .toast.error { border-left: 3px solid var(--error); }
    .toast.info { border-left: 3px solid var(--brass); }
    .icon {
      font-size: 13px;
      font-weight: 700;
      flex-shrink: 0;
      margin-top: 1px;
    }
    .toast.success .icon { color: var(--success); }
    .toast.error .icon { color: var(--error); }
    .toast.info .icon { color: var(--brass); }
    .text { flex: 1; color: var(--ink-900); }
    .dismiss {
      background: none;
      border: none;
      color: var(--slate-light);
      cursor: pointer;
      font-size: 11px;
      padding: 2px;
      line-height: 1;
      flex-shrink: 0;
    }
    .dismiss:hover { color: var(--slate); }

    @keyframes slide-in {
      from { opacity: 0; transform: translateY(8px); }
      to { opacity: 1; transform: translateY(0); }
    }
  `],
})
export class ToastStackComponent {
  constructor(public toastService: ToastService) {}
}
