import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { ToastService } from '../services/toast.service';

/**
 * Centralized HTTP error handling. Individual components still get the
 * error via the Observable (for inline UI states like a failed message
 * bubble), but this guarantees a toast fires for every failed request
 * without every call site needing to remember to add one.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const toast = inject(ToastService);

  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      let message = 'Something went wrong. Please try again.';

      if (err.status === 0) {
        message = 'Could not reach the server. It may be waking up (Render free tier can take ~30s) — try again shortly.';
      } else if (err.status === 413) {
        message = 'That file is too large.';
      } else if (err.status >= 500) {
        message = 'Server error. Please try again in a moment.';
      } else if (typeof err.error === 'string' && err.error.trim()) {
        message = err.error;
      }

      toast.error(message);
      return throwError(() => new Error(message));
    })
  );
};
