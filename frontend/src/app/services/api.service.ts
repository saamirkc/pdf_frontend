import { Injectable } from '@angular/core';
import { HttpClient, HttpEvent, HttpEventType, HttpParams, HttpRequest } from '@angular/common/http';
import { Observable } from 'rxjs';
import { filter, map } from 'rxjs/operators';
import { environment } from '../../environments/environment';

export interface UploadProgress {
  progress: number; // 0-100
  done: boolean;
  responseText?: string;
}

/**
 * Talks to the two endpoints that exist on the backend today:
 *   GET  /chat/query?message=...&userId=...   -> plain text answer
 *   POST /document/add (multipart: file, userId) -> plain text confirmation
 *
 * There is intentionally no list/delete call here — the backend doesn't
 * expose those endpoints yet (see README). The sidebar's document list is
 * tracked client-side for the current session only.
 */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly baseUrl = environment.apiBaseUrl;

  constructor(private http: HttpClient) {}

  query(message: string, userId: string): Observable<string> {
    const params = new HttpParams().set('message', message).set('userId', userId);
    return this.http.get(`${this.baseUrl}/chat/query`, { params, responseType: 'text' });
  }

  uploadPdf(file: File, userId: string): Observable<UploadProgress> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('userId', userId);

    const req = new HttpRequest('POST', `${this.baseUrl}/document/add`, formData, {
      reportProgress: true,
      responseType: 'text',
    });

    return this.http.request<string>(req).pipe(
      filter(
        (event: HttpEvent<string>) =>
          event.type === HttpEventType.UploadProgress || event.type === HttpEventType.Response
      ),
      map((event: HttpEvent<string>): UploadProgress => {
        if (event.type === HttpEventType.UploadProgress) {
          const progress = event.total ? Math.round((100 * event.loaded) / event.total) : 0;
          return { progress, done: false };
        }
        // HttpEventType.Response
        return { progress: 100, done: true, responseText: (event as any).body ?? '' };
      })
    );
  }
}
