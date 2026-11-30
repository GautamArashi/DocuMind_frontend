# DocuMind AI — Figma Make UI Migration Plan

## 1. Prototype Structure (`./figma-design`)

The Figma Make prototype is a self-contained React + TypeScript + Tailwind v4 app:
- `figma-design/src/index.css`: Imports `Outfit` and `Noto Sans Devanagari` fonts, defines `--font-sans`, `--breakpoint-md: 50rem`, and `appear` / `slide-in` keyframes.
- `figma-design/src/App.tsx`: Contains all visual tokens, inline SVG icons, base primitives, mock data, and screens:
  - **Theme system**: `#0b0b10` dark canvas, ambient glow orbs, `rounded-[24px] border-white/10 bg-white/[0.035] backdrop-blur-2xl` glass surfaces, and CSS variables `--accent`, `--on-accent`, `--accent-glow` supporting **Lime** (`#d4f53c`, default) and **Violet** (`#a78bfa`, alternate).
  - **Screens**: `PublicScreen` (landing, login, signup), `Home` (notebooks grid/list + hero card), `CoreWorkspace` (pill top bar, 3-panel Sources/Chat/Studio + mobile bottom tabs + SourceViewer drawer + AddSources modal), `StudioCreate`, `QuizPlayer`, `DocumentOutput`, `ProfileScreen`, `Foundations`/`StateGallery`, and `404`.
- **Dependencies**: Prototype uses only `react`, `react-dom`, `tailwindcss`. No new npm dependencies are required in `./frontend` (we already have `react-router-dom`, `framer-motion`, `lucide-react`, `react-markdown`, `remark-gfm`).

## 2. Screen & Route Mapping

| Prototype Screen | Target Route | Target Component(s) |
| --- | --- | --- |
| `PublicScreen` (`landing`) | `/` (public) | `LandingPage.jsx` |
| `PublicScreen` (`login`) | `/login` | `LoginPage.jsx` + `AuthLayout.jsx` + `GoogleSignInSection.jsx` |
| `PublicScreen` (`signup`) | `/signup` | `SignupPage.jsx` + `AuthLayout.jsx` + `GoogleSignInSection.jsx` |
| `Home` (Notebooks) | `/app` (protected) | `NotebooksHomePage.jsx` |
| `CoreWorkspace` + modals | `/notebook/:id` (protected) | `AppPage.jsx`, `TopBar.jsx`, `SourcesPanel.jsx`, `ChatPanel.jsx`, `StudioPanel.jsx`, `AddSourcesModal.jsx`, `SourceViewer.jsx`, `CreateQuizModal.jsx`, `CreateOutputModal.jsx`, `QuizPlayerModal.jsx`, `DocumentViewerModal.jsx` |
| `ProfileScreen` | `/profile` (protected) | `ProfilePage.jsx` |
| `Foundations` / `StateGallery` | `/dev-ui` (dev only) | `DevUiPage.jsx` |
| `404` | `*` | `NotFoundPage.jsx` |

## 3. Logic Layer (Preserved) vs. Visual Layer (Replaced)

### Preserved Logic Files
- `src/lib/api.js`: Fetch wrapper (`get`, `post`, `patch`, `del`, `getBlob`, `upload` XHR with progress, auth token header, error extraction, 401 session-expired event).
- `src/lib/citations.js`: Citation parsing (`[n]`) and snippet highlight range matching.
- `src/context/AuthContext.jsx`: JWT auth, login/signup/Google auth, `refreshUser`, `updateUser`, `logout`.
- `src/context/WorkspaceContext.jsx`: Notebook-scoped sources, selection persistence, upload queue, studio items, quiz scores, chat messages, `AbortController` generation, auto-title refresh.

### Added / Updated Foundation
- `src/context/ThemeContext.jsx`: Persists `Lime` (default) / `Violet` (alternate) theme in `localStorage` and applies `--accent`, `--on-accent`, `--accent-glow` CSS variables.

### Visual Layer (Replaced / Ported to Prototype Design)
- `index.html`, `src/index.css` (Outfit + Noto Sans Devanagari, `#0b0b10` canvas, glow orbs, glass utilities, `@media print`).
- `src/components/ui/*` (`Button`, `Input`, `GlassCard`, `Badge`, `Modal`, `Toast`, `Skeleton`, `EmptyState`, `IconButton`, `Spinner`, `ErrorBoundary`, `ServerHealthBanner`).
- `src/components/auth/*` and `src/components/workspace/*`.
- `src/pages/*`.

## 4. Prototype Features Without Backend Support
- **Notebook `subject` / category labels & per-notebook custom color**: Backend notebooks have `emoji`, `title`, `source_kinds`, `preview_sources`, `source_count`, `output_count`, `message_count`, `created_at`, `updated_at`. Category labels are omitted; card accent tint derives deterministically from notebook id/index.
- **Demo state switchers & simulated delays/errors**: Removed completely; replaced with real API loading/error/retry states.
- **Static "Source excerpt" toggle inside QuizPlayer**: Uses real `source` chip from `payload.questions[i].source` (and full `explanation`).
