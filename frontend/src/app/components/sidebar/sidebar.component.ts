import { Component, EventEmitter, Output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UploadComponent } from '../upload/upload.component';
import { UserService } from '../../services/user.service';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, FormsModule, UploadComponent],
  template: `
    <aside class="sidebar">
      <div class="brand">
        <span class="brand-mark">§</span>
        <span class="brand-name">Marginal</span>
      </div>

      <button class="new-chat" (click)="newChat.emit()">
        <span class="plus">+</span> New chat
      </button>

      <div class="section">
        <div class="section-label">Documents</div>
        <app-upload (uploaded)="documentsChanged.emit()" />
      </div>

      <div class="spacer"></div>

      <div class="profile">
        @if (editingUserId()) {
          <input
            #userIdInput
            class="userid-input"
            [(ngModel)]="draftUserId"
            (blur)="commitUserId()"
            (keydown.enter)="commitUserId()"
          />
        } @else {
          <button class="profile-row" (click)="startEdit()">
            <span class="profile-avatar">{{ initials() }}</span>
            <span class="profile-id">{{ user.userId() }}</span>
            <span class="edit-hint">Edit</span>
          </button>
        }
        <div class="profile-caption">Session identity · no login yet</div>
      </div>
    </aside>
  `,
  styles: [`
    .sidebar {
      display: flex;
      flex-direction: column;
      height: 100%;
      background: var(--ink-900);
      color: var(--paper);
      padding: 18px 14px;
      width: 272px;
      flex-shrink: 0;
    }

    .brand {
      display: flex;
      align-items: baseline;
      gap: 8px;
      padding: 4px 8px 20px;
    }
    .brand-mark {
      font-family: var(--font-display);
      color: var(--brass);
      font-size: 20px;
    }
    .brand-name {
      font-family: var(--font-display);
      font-size: 17px;
      font-weight: 600;
      letter-spacing: 0.2px;
    }

    .new-chat {
      display: flex;
      align-items: center;
      gap: 8px;
      background: rgba(251, 250, 247, 0.06);
      border: 1px solid rgba(251, 250, 247, 0.14);
      color: var(--paper);
      border-radius: var(--radius-md);
      padding: 10px 12px;
      font-size: 13.5px;
      font-weight: 500;
      cursor: pointer;
      transition: background 0.15s ease;
      margin-bottom: 22px;
    }
    .new-chat:hover { background: rgba(251, 250, 247, 0.12); }
    .plus { color: var(--brass-light); font-weight: 700; }

    .section-label {
      font-family: var(--font-mono);
      font-size: 10.5px;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: rgba(251, 250, 247, 0.45);
      margin-bottom: 10px;
      padding: 0 2px;
    }

    /* Upload component sits on the dark sidebar — override its paper-toned
       styles locally so it reads correctly against ink-900. */
    .section ::ng-deep .dropzone {
      background: rgba(251, 250, 247, 0.05);
      border-color: rgba(251, 250, 247, 0.18);
    }
    .section ::ng-deep .dz-title { color: var(--paper); }
    .section ::ng-deep .dz-subtitle { color: rgba(251, 250, 247, 0.5); }
    .section ::ng-deep .doc-card {
      background: rgba(251, 250, 247, 0.06);
      border-color: rgba(251, 250, 247, 0.14);
    }
    .section ::ng-deep .doc-name { color: var(--paper); }

    .spacer { flex: 1; }

    .profile {
      border-top: 1px solid rgba(251, 250, 247, 0.12);
      padding-top: 12px;
    }
    .profile-row {
      display: flex;
      align-items: center;
      gap: 8px;
      width: 100%;
      background: none;
      border: none;
      cursor: pointer;
      padding: 6px 4px;
      border-radius: var(--radius-sm);
      color: var(--paper);
    }
    .profile-row:hover { background: rgba(251, 250, 247, 0.06); }
    .profile-row:hover .edit-hint { opacity: 1; }
    .profile-avatar {
      width: 26px; height: 26px;
      border-radius: 50%;
      background: var(--brass);
      color: var(--ink-900);
      font-family: var(--font-mono);
      font-size: 11px;
      font-weight: 700;
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
    }
    .profile-id {
      font-family: var(--font-mono);
      font-size: 12.5px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      flex: 1;
      text-align: left;
    }
    .edit-hint {
      font-size: 10.5px;
      color: rgba(251, 250, 247, 0.45);
      opacity: 0;
      transition: opacity 0.15s ease;
    }
    .userid-input {
      width: 100%;
      background: rgba(251, 250, 247, 0.08);
      border: 1px solid var(--brass);
      border-radius: var(--radius-sm);
      color: var(--paper);
      font-family: var(--font-mono);
      font-size: 12.5px;
      padding: 6px 8px;
    }
    .profile-caption {
      font-size: 10.5px;
      color: rgba(251, 250, 247, 0.4);
      padding: 6px 4px 0;
    }
  `],
})
export class SidebarComponent {
  @Output() newChat = new EventEmitter<void>();
  @Output() documentsChanged = new EventEmitter<void>();

  editingUserId = signal(false);
  draftUserId = '';

  constructor(public user: UserService) {}

  initials(): string {
    const id = this.user.userId();
    return id.slice(0, 2).toUpperCase();
  }

  startEdit(): void {
    this.draftUserId = this.user.userId();
    this.editingUserId.set(true);
  }

  commitUserId(): void {
    if (this.draftUserId.trim()) {
      this.user.setUserId(this.draftUserId);
    }
    this.editingUserId.set(false);
  }
}
