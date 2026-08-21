# Marginal — RAG PDF Chat (Angular frontend)

Chat with your uploaded PDFs, grounded in their actual content. Talks to your
Spring Boot backend at `https://render-backend-nu42.onrender.com`.

## What's actually wired up (and what isn't)

This frontend only calls endpoints that exist on your backend today:

| Endpoint | Used for |
|---|---|
| `POST /document/add` (multipart: `file`, `userId`) | PDF upload |
| `GET /chat/query?message=...&userId=...` | Asking a question |

**Not backed by real endpoints yet** — flagged clearly so nothing is silently faked:

- **Document list / delete** — your backend has no `GET /document/list` or
  `DELETE /document/{key}`. The sidebar's document list is tracked
  **client-side, for the current browser session only**. Refreshing the page
  clears it (the documents themselves are still fine in your vector store —
  you just lose the sidebar list). Add those two endpoints when you want this
  to persist across reloads; the frontend changes needed are small (swap the
  in-memory `signal` in `upload.component.ts` for calls to the new routes).
- **"Processing" status** — the upload API returns as soon as the file is
  chunked and embedded (it's synchronous), so there's no real intermediate
  "processing" state from the server. The UI shows a brief processing beat
  after upload completes, purely for perceived feedback — it doesn't reflect
  a real backend state.
- **Auth** — there's no login. The `userId` shown in the sidebar is a random
  ID generated on first visit and persisted in that browser's `localStorage`.
  Click it to change it to whatever value you want to test with. This is a
  placeholder, not a security boundary.

## Run locally

```bash
npm install
npm start
```

Visit `http://localhost:4200`. This dev build points at `http://localhost:8080`
(see `src/environments/environment.ts`) — run your Spring Boot backend
locally alongside it, or temporarily point that URL at the deployed Render
backend to test against it directly.

**CORS:** your backend's `CorsConfig` needs to allow whatever origin you're
testing from. For local dev:

```java
.allowedOrigins("http://localhost:4200")
```

## Production build

```bash
npm run build
```

This runs `ng build --configuration production`, which swaps in
`src/environments/environment.prod.ts` — already set to:

```ts
apiBaseUrl: 'https://render-backend-nu42.onrender.com'
```

No `localhost` references exist anywhere in the production bundle. Output
lands in `dist/rag-chat-frontend/browser/`.

**Environment variables:** none required. The backend URL is a compile-time
constant in `environment.prod.ts`, not a runtime env var — standard for
Angular static builds. If the backend URL changes later, edit that file and
rebuild/redeploy; there's nothing to configure in a hosting dashboard.

## Before you deploy: update backend CORS

Your Spring Boot `CorsConfig` currently allows only `localhost` origins. Add
your production frontend's URL once you know it (Render gives you
`https://your-service-name.onrender.com` after first deploy):

```java
registry.addMapping("/**")
        .allowedOrigins(
            "http://localhost:4200",
            "https://your-frontend-name.onrender.com"
        )
        .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS")
        .allowedHeaders("*");
```

Redeploy the backend after this change — CORS is enforced server-side, so
the frontend can't work around a missing origin.

## Deploy to Render (Docker web service — recommended)

This repo includes a `../Dockerfile` + `nginx.conf` that build the Angular app
and serve the static files.

1. Push this folder to a GitHub repo.
2. Render dashboard → **New → Web Service** → connect the repo.
3. Render detects the `../Dockerfile` automatically (**Environment: Docker**).
   No build/start command fields needed — the Dockerfile handles both.
4. Deploy. Render builds the image (`npm install && npm run build`, then
   copies the output into an nginx image) and serves it on port 80.
5. Once live, copy the resulting URL and add it to your backend's CORS
   config (see above), then redeploy the backend.

## Deploy to Vercel (alternative)

Vercel doesn't need the Dockerfile — it builds Angular natively.

1. Import the repo in the Vercel dashboard.
2. **Build command:** `npm run build`
3. **Output directory:** `dist/rag-chat-frontend/browser`
4. **Install command:** `npm install` (default)
5. Deploy. Add the resulting `*.vercel.app` URL to your backend's CORS
   config afterward.

## Notes on the Render free tier

Your backend is on Render's free tier, which spins down after inactivity.
The first request after idle can take ~20–30 seconds to wake it back up —
the app's error handling accounts for this (a timed-out request shows a
"server may be waking up" toast rather than a raw error), but the first
chat message after a period of inactivity may genuinely just be slow. This
is expected, not a bug.

## Project structure

```
src/app/
  components/
    sidebar/    — branding, new chat, document list, user identity
    upload/     — drag-and-drop PDF upload with progress
    chat/       — message list, composer, empty state
    message/    — single message bubble, markdown rendering, copy/retry
    toast/      — global toast notifications
  services/
    api.service.ts       — the two real backend calls
    user.service.ts       — placeholder userId, persisted to localStorage
    toast.service.ts      — toast queue
  interceptors/
    error.interceptor.ts  — centralizes HTTP error to toast handling
  utils/
    markdown.ts            — marked + DOMPurify, sanitized before render
```
