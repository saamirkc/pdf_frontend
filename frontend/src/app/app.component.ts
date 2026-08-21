import { Component, ViewChild, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SidebarComponent } from './components/sidebar/sidebar.component';
import { ChatComponent } from './components/chat/chat.component';
import { ToastStackComponent } from './components/toast/toast.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, SidebarComponent, ChatComponent, ToastStackComponent],
  template: `
    <div class="app-shell">
      <div class="sidebar-wrap" [class.open]="mobileSidebarOpen()">
        <app-sidebar (newChat)="onNewChat()" (documentsChanged)="onDocumentsChanged()" />
      </div>

      @if (mobileSidebarOpen()) {
        <div class="scrim" (click)="mobileSidebarOpen.set(false)"></div>
      }

      <main class="main">
        <header class="header">
          <button class="menu-btn" (click)="mobileSidebarOpen.set(true)" aria-label="Open documents menu">☰</button>
          <div class="header-text">
            <span class="header-title">{{ hasDocuments() ? 'Chatting with your documents' : 'No documents yet' }}</span>
            <span class="header-sub">{{ hasDocuments() ? 'Answers are grounded in what you uploaded' : 'Upload a PDF to get started' }}</span>
          </div>
        </header>

        <app-chat #chat />
      </main>

      <app-toast-stack />
    </div>
  `,
  styles: [`
    .app-shell {
      display: flex;
      height: 100vh;
      overflow: hidden;
    }

    .scrim {
      display: none;
    }

    .main {
      flex: 1;
      display: flex;
      flex-direction: column;
      min-width: 0;
      background: var(--paper);
    }

    .header {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 14px clamp(16px, 4vw, 32px);
      border-bottom: 1px solid var(--hairline);
      background: var(--paper);
    }
    .menu-btn {
      display: none;
      background: none;
      border: none;
      font-size: 18px;
      cursor: pointer;
      color: var(--ink-900);
      padding: 4px;
    }
    .header-text { display: flex; flex-direction: column; }
    .header-title {
      font-family: var(--font-display);
      font-size: 15px;
      font-weight: 600;
      color: var(--ink-900);
    }
    .header-sub {
      font-size: 11.5px;
      color: var(--slate-light);
    }

    @media (max-width: 860px) {
      .menu-btn { display: block; }

      .sidebar-wrap {
        position: fixed;
        top: 0; left: 0; bottom: 0;
        z-index: 200;
        transform: translateX(-100%);
        transition: transform 0.22s ease;
      }
      .sidebar-wrap.open { transform: translateX(0); }

      .scrim {
        display: block;
        position: fixed;
        inset: 0;
        background: rgba(20, 33, 61, 0.45);
        z-index: 150;
      }
    }
  `],
})
export class AppComponent {
  @ViewChild('chat') chatComponent?: ChatComponent;

  mobileSidebarOpen = signal(false);
  hasDocuments = signal(false);

  onNewChat(): void {
    this.chatComponent?.clear();
    this.mobileSidebarOpen.set(false);
  }

  onDocumentsChanged(): void {
    this.hasDocuments.set(true);
  }
}
