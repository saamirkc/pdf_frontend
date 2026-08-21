import { Component, EventEmitter, Output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from '../../services/api.service';
import { UserService } from '../../services/user.service';
import { ToastService } from '../../services/toast.service';
import { TrackedDocument } from '../../models/document';

const MAX_SIZE_BYTES = 20 * 1024 * 1024; // 20MB

@Component({
  selector: 'app-upload',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      class="dropzone"
      [class.dragging]="isDragging()"
      (dragover)="onDragOver($event)"
      (dragleave)="onDragLeave($event)"
      (drop)="onDrop($event)"
      (click)="fileInput.click()"
      role="button"
      tabindex="0"
      (keydown.enter)="fileInput.click()"
      aria-label="Upload a PDF document"
    >
      <input #fileInput type="file" accept="application/pdf" hidden (change)="onFileSelected($event)" />
      <div class="dz-icon">⤒</div>
      <p class="dz-title">Drop a PDF here</p>
      <p class="dz-subtitle">or click to browse · up to 20MB</p>
    </div>

    @if (documents().length > 0) {
      <div class="doc-list">
        @for (doc of documents(); track doc.id) {
          <div class="doc-card" [class.error]="doc.status === 'error'">
            <div class="doc-icon">PDF</div>
            <div class="doc-info">
              <div class="doc-name" [title]="doc.fileName">{{ doc.fileName }}</div>
              <div class="doc-sub">
                @switch (doc.status) {
                  @case ('uploading') { <span>Uploading… {{ doc.progress }}%</span> }
                  @case ('processing') { <span>Processing…</span> }
                  @case ('ready') { <span class="ready">Ready to query</span> }
                  @case ('error') { <span class="failed">{{ doc.errorMessage || 'Upload failed' }}</span> }
                }
              </div>
              @if (doc.status === 'uploading') {
                <div class="progress-track">
                  <div class="progress-fill" [style.width.%]="doc.progress"></div>
                </div>
              }
            </div>
            <button class="doc-remove" (click)="remove(doc.id)" aria-label="Remove from list">✕</button>
          </div>
        }
      </div>
    }
  `,
  styles: [`
    .dropzone {
      border: 1.5px dashed var(--hairline);
      border-radius: var(--radius-md);
      padding: 22px 14px;
      text-align: center;
      cursor: pointer;
      transition: border-color 0.15s ease, background 0.15s ease;
      background: var(--paper-dim);
    }
    .dropzone:hover, .dropzone.dragging {
      border-color: var(--brass);
      background: rgba(184, 137, 44, 0.06);
    }
    .dz-icon {
      font-size: 18px;
      color: var(--brass);
      margin-bottom: 4px;
    }
    .dz-title {
      margin: 0;
      font-size: 13.5px;
      font-weight: 600;
      color: var(--ink-900);
    }
    .dz-subtitle {
      margin: 2px 0 0;
      font-size: 11.5px;
      color: var(--slate-light);
    }

    .doc-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-top: 12px;
    }
    .doc-card {
      display: flex;
      align-items: center;
      gap: 10px;
      background: var(--white);
      border: 1px solid var(--hairline);
      border-radius: var(--radius-sm);
      padding: 8px 10px;
      animation: rise 0.2s ease-out;
    }
    .doc-card.error { border-color: var(--error); background: var(--error-bg); }

    .doc-icon {
      flex-shrink: 0;
      width: 30px; height: 34px;
      background: var(--ink-900);
      color: var(--brass-light);
      font-family: var(--font-mono);
      font-size: 9px;
      font-weight: 700;
      display: flex; align-items: center; justify-content: center;
      border-radius: 3px;
    }
    .doc-info { flex: 1; min-width: 0; }
    .doc-name {
      font-size: 12.5px;
      font-weight: 500;
      color: var(--ink-900);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .doc-sub {
      font-size: 11px;
      color: var(--slate-light);
      margin-top: 1px;
      font-family: var(--font-mono);
    }
    .doc-sub .ready { color: var(--success); }
    .doc-sub .failed { color: var(--error); }

    .progress-track {
      height: 3px;
      background: var(--paper-dim);
      border-radius: 2px;
      margin-top: 5px;
      overflow: hidden;
    }
    .progress-fill {
      height: 100%;
      background: var(--brass);
      transition: width 0.2s ease;
    }

    .doc-remove {
      background: none; border: none; cursor: pointer;
      color: var(--slate-light);
      font-size: 10px; flex-shrink: 0; padding: 4px;
    }
    .doc-remove:hover { color: var(--error); }

    @keyframes rise {
      from { opacity: 0; transform: translateY(4px); }
      to { opacity: 1; transform: translateY(0); }
    }
  `],
})
export class UploadComponent {
  @Output() uploaded = new EventEmitter<void>();

  documents = signal<TrackedDocument[]>([]);
  isDragging = signal(false);

  constructor(
    private api: ApiService,
    private user: UserService,
    private toast: ToastService
  ) {}

  onDragOver(e: DragEvent): void {
    e.preventDefault();
    this.isDragging.set(true);
  }

  onDragLeave(e: DragEvent): void {
    e.preventDefault();
    this.isDragging.set(false);
  }

  onDrop(e: DragEvent): void {
    e.preventDefault();
    this.isDragging.set(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) this.handleFile(file);
  }

  onFileSelected(e: Event): void {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) this.handleFile(file);
    input.value = '';
  }

  private handleFile(file: File): void {
    if (file.type !== 'application/pdf') {
      this.toast.error('Only PDF files are supported.');
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      this.toast.error('File is larger than the 20MB limit.');
      return;
    }

    const id = crypto.randomUUID();
    const doc: TrackedDocument = {
      id,
      fileName: file.name,
      sizeBytes: file.size,
      status: 'uploading',
      progress: 0,
    };
    this.documents.update((d) => [doc, ...d]);

    this.api.uploadPdf(file, this.user.userId()).subscribe({
      next: (event) => {
        if (!event.done) {
          this.updateDoc(id, { progress: event.progress });
        } else {
          // File has been received; backend is chunking + embedding it.
          // There's no processing-complete signal from the API, so show a
          // brief "processing" beat before marking ready.
          this.updateDoc(id, { status: 'processing', progress: 100 });
          setTimeout(() => {
            this.updateDoc(id, { status: 'ready' });
            this.toast.success(`${file.name} is ready to query.`);
            this.uploaded.emit();
          }, 900);
        }
      },
      error: (err) => {
        this.updateDoc(id, { status: 'error', errorMessage: err.message ?? 'Upload failed' });
      },
    });
  }

  private updateDoc(id: string, patch: Partial<TrackedDocument>): void {
    this.documents.update((docs) => docs.map((d) => (d.id === id ? { ...d, ...patch } : d)));
  }

  remove(id: string): void {
    // Client-side only: the backend has no delete endpoint yet, so this
    // just removes it from this session's visible list.
    this.documents.update((docs) => docs.filter((d) => d.id !== id));
  }
}
