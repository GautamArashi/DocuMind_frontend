# DocuMind AI — Frontend

React + Vite + Tailwind CSS v4 frontend for **DocuMind AI**, featuring a dark glass UI with **Lime** (default) and **Violet** accent themes, pill navigation, a Notebooks home page, a 3-panel study workspace, and a Profile & preferences page.

## Prerequisites

- Node.js 18+ and npm
- Running DocuMind AI backend on `http://127.0.0.1:8000`

## Setup & Development

```bash
cd frontend
npm install
npm run dev
```

Vite serves the app at `http://localhost:5173` and proxies all `/api/*` requests to `http://127.0.0.1:8000` (configured in `vite.config.js`).

## Build & Preview

```bash
npm run build
npm run preview
```

`npm run build` outputs the production bundle to `frontend/dist/`.

## Routes

- `/` — Public landing page
- `/login`, `/signup` — Email/username + password and Google Identity Services auth
- `/app` — Notebooks home (search, sort, grid/list view, create/rename/delete)
- `/notebook/:id` — 3-panel study workspace (Sources, Chat, Studio)
- `/profile` — Identity, usage stats, profile edit, password/Google setup, theme & language preferences, local data clear, account deletion
- `/dev-ui` — UI foundations showcase (development mode only)

## Environment Variables

Copy `.env.example` to `.env` if needed. Never place API keys, JWT secrets, or OAuth client secrets in frontend environment files — all secrets are managed in `backend/.env`.

## Project Structure

```text
frontend/
├── public/
│   └── favicon.svg
├── src/
│   ├── components/
│   │   ├── auth/          # AuthLayout, GoogleSignInSection
│   │   ├── ui/            # GlassCard, Button, Input, Modal, Toast, ErrorBoundary, ServerHealthBanner, etc.
│   │   └── workspace/     # TopBar, AvatarMenu, SourcesPanel, ChatPanel, StudioPanel, modals & viewers
│   ├── context/           # AuthContext, ThemeContext, WorkspaceContext
│   ├── lib/               # api.js (fetch/upload helpers + 401 session handling), citations.js
│   ├── pages/             # LandingPage, NotebooksHomePage, AppPage, ProfilePage, LoginPage, SignupPage, DevUiPage, NotFoundPage
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── MIGRATION.md
├── index.html
├── package.json
└── vite.config.js
```
