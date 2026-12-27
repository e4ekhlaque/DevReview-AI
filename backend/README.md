# DevReview-AI Backend

FastAPI API for accounts, PostgreSQL persistence, public GitHub repositories, pull-request reviews, findings, feedback, and workspace settings.

## Local setup (Windows PowerShell)

1. Copy `backend\.env.example` to `backend\.env`. Set a unique `JWT_SECRET` and add your OpenAI-compatible provider key as `OPENAI_API_KEY`.
2. From the project root, start PostgreSQL with Docker Compose:

   ```powershell
   docker compose --env-file backend/.env up -d postgres
   ```

3. Install and start the API:

   ```powershell
   cd backend
   python -m venv .venv
   .\.venv\Scripts\Activate.ps1
   python -m pip install -r requirements.txt
   alembic upgrade head
   uvicorn app.main:app --reload
   ```

   If `backend\.venv` already exists, activate it instead of creating it again.

4. In another terminal, run the frontend:

   ```powershell
   cd frontend
   npm install
   npm run dev
   ```

The Vite development server proxies `/api` to `http://127.0.0.1:8000`. Open the URL printed by Vite, create an account, connect a **public** GitHub repository, then start a review for an open pull request. API documentation is available at `http://127.0.0.1:8000/docs`.

## Configuration and data handling

- Database schema changes are managed with Alembic. Apply migrations with `alembic upgrade head`.
- Passwords are stored as PBKDF2-SHA256 hashes; API access uses expiring bearer JWTs.
- The GitHub integration only reads public repositories and does not request or store GitHub credentials.
- Starting an AI review requires an `OPENAI_API_KEY`. After the user confirms in the UI, the pull-request diff is sent from the backend to the configured OpenAI-compatible provider. The key stays on the server.
- Keep `backend\.env` private. The values in `.env.example` are for local development only; use a strong unique JWT secret and managed secrets in production. Serve production traffic over HTTPS and configure `CORS_ORIGINS` for the deployed frontend.
- Self-registration is enabled for this initial version. Add email verification, abuse/rate limiting, and operational monitoring before making a public production deployment.

## Tests

```powershell
python -m unittest discover -s tests -v
```

The API tests use an isolated in-memory SQLite database and mock external GitHub/provider responses; the application itself is configured for PostgreSQL.
