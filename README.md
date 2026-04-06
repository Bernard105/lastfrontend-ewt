# EasyWorkTogether frontend

This Vite frontend is prepared for deployment on Vercel and is aligned with the patched Render backend.

## Highlights in this revision

- auth-aware landing page CTAs
- dynamic OAuth provider buttons from `/api/oauth/providers`
- OAuth callback exchange flow using one-time codes
- WebSocket bootstrapping with short-lived `ws_ticket`
- improved mobile `/workspaces` and mobile nav overflow behavior
- friend search by public `#id`
- lightweight emoji suggestions in the chat composer
- SPA routing support through `vercel.json`

## Local development

```bash
npm install
npm run dev
```

## Production build

```bash
npm run build
```

## Required Vercel environment variables

- `VITE_API_BASE_URL=https://your-render-backend.onrender.com`
- `VITE_ENABLE_DEMO_AUTH=false`

## Routing notes

`vercel.json` rewrites all routes to `index.html`, so direct refreshes on these routes continue to work:

- `/login`
- `/register`
- `/workspaces`
- `/tasks`
- `/oauth/callback`

## Deployment notes

- Set `VITE_API_BASE_URL` to the production Render backend URL.
- The backend `FRONTEND_BASE_URL` should point back to the Vercel production domain.
- The frontend automatically hides OAuth providers whose secrets are missing on the backend.
- OAuth callback handling expects a one-time `code` in the browser URL and immediately exchanges it for a session via `/api/oauth/exchange`.
- WebSocket connections are opened only after the frontend requests `/api/realtime/ws-ticket`.

## Platform admin dashboard

- `/admin` is a dedicated platform-level control area, separate from workspace-local admin flows.
- Access requires `user.is_system_admin = true` from the backend profile/session payload.
- The dashboard uses real `/api/admin/*` aggregation endpoints for overview, users, workspaces, tasks and activity.
