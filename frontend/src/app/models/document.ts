export type DocumentStatus = 'uploading' | 'processing' | 'ready' | 'error';

export interface TrackedDocument {
  id: string;
  fileName: string;
  sizeBytes: number;
  status: DocumentStatus;
  progress: number;
  errorMessage?: string;
}
