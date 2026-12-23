# ReviewAI Frontend

Responsive React dashboard for the AI Code Reviewer project, built with Vite.

## Run locally

```powershell
npm install
npm run dev
```

The development server prints the local URL when it starts. To create and preview a production build:

```powershell
npm run build
npm run preview
```

## Functionality

- Account registration, login, and logout using the backend API
- Searchable dashboard populated from PostgreSQL-backed API data
- Public GitHub repository connection and removal
- Open pull request listing and AI review launch
- Review history, findings, resolution state, and usefulness feedback
- Persisted workspace settings and review analytics
- Responsive sidebar navigation and layouts for mobile screens

The frontend expects the backend at `/api`; Vite proxies this to `http://127.0.0.1:8000` during development. For a separate production API host, set `VITE_API_BASE_URL` at build time.
