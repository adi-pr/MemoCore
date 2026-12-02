# MemoCore

MemoCore turns the Markdown in your GitHub repositories into a private assistant. Ask a question in plain language and it answers from your own notes, citing the files it used and linking to them on GitHub. Everything runs on your own machines: local embedding and language models, your own database, one user.

## What it does

- **Chat with your notes.** Answers are grounded in your repositories and cite their sources as `[1]`, `[2]`, each linked to the file on GitHub. If nothing relevant is found, it says so instead of guessing.
- **Hybrid search.** Dense vector search and BM25 keyword search run in parallel, and a cross-encoder reranks the merged results. The search page shows the raw passages and their scores, which is useful for seeing why chat answered the way it did.
- **Repository sync.** Add a GitHub repository and a background worker clones it, splits each Markdown file into heading-aware chunks and embeds them. Sync again whenever you like, and follow each run's progress, history and errors.
- **Service status.** Settings shows whether the backend and LM Studio are reachable and whether the chat model is loaded.

## How it works

```mermaid
flowchart LR
    subgraph Browser
        UI[Next.js pages]
    end

    subgraph Frontend["Frontend (Next.js server)"]
        Chat["/api/chat"]
    end

    subgraph Backend["Backend (FastAPI)"]
        API[REST API]
        Worker[Sync worker]
    end

    GitHub[(GitHub repositories)]
    DB[(Supabase<br/>Postgres + pgvector)]
    Ollama[Ollama<br/>embeddings]
    LMStudio[LM Studio<br/>chat model]

    UI --> Frontend
    Frontend -- "search, repositories" --> API
    Chat -- "stream answer" --> LMStudio
    Worker -- "clone over SSH" --> GitHub
    Worker -- "embed chunks" --> Ollama
    Worker --> DB
    API -- "embed query" --> Ollama
    API --> DB
```

1. **Ingest.** The worker clones a repository over SSH, finds every `.md` file, splits it into chunks along its headings and embeds each chunk with Ollama (`nomic-embed-text`). Chunks and vectors are stored in Supabase.
2. **Retrieve.** A query is embedded and matched by cosine similarity, while BM25 matches it by keywords. The two result sets are merged and reranked by a cross-encoder (`ms-marco-MiniLM-L6-v2`).
3. **Answer.** The Next.js server takes the top passages, numbers them as sources in the system prompt and streams the answer from LM Studio with the Vercel AI SDK. The sources are streamed alongside, so the page can list and link them.

The browser only talks to the Next.js server. The backend, the database keys and the models stay server-side.

## Tech stack

| Part     | Built with                                                                                           |
| -------- | ---------------------------------------------------------------------------------------------------- |
| Frontend | Next.js 16 (App Router), React 19, TypeScript, Vercel AI SDK, shadcn/ui, Tailwind CSS v4, Streamdown |
| Backend  | Python, FastAPI, Pydantic, rank-bm25, sentence-transformers                                          |
| Data     | Supabase (Postgres, pgvector, Auth)                                                                  |
| Models   | Ollama for embeddings, LM Studio for answers (any OpenAI-compatible server works)                    |
| Tooling  | Docker Compose, uv, Vitest, Testing Library, pytest                                                  |

## Running it

### What you need

- Docker with Compose
- A Supabase project, hosted or self-hosted
- [Ollama](https://ollama.com) with the embedding model: `ollama pull nomic-embed-text`
- [LM Studio](https://lmstudio.ai) with a chat model loaded and its server running. Turn on **Serve on Local Network** so the containers can reach it.
- A GitHub SSH deploy key with read access to your repositories, at `~/.ssh/memo_deploy_key`

### 1. Create the database tables

Run [backend/migrations/init.sql](backend/migrations/init.sql) in the Supabase SQL editor. It is safe to re-run.

### 2. Configure

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```

- In `backend/.env`, set `SUPABASE_URL`, `SUPABASE_KEY` (the secret key, `sb_secret_…`) and `OLLAMA_HOST`.
- In `frontend/.env.local`, set `SUPABASE_URL`, `SUPABASE_SECRET_KEY` and `LLM_MODEL` (the model's identifier in LM Studio).

Compose sets the frontend's `API_URL` and `LMSTUDIO_HOST` for you. Use addresses the containers can reach: `localhost` inside a container means the container itself.

### 3. Start everything

```bash
docker compose up -d --build
```

This starts three containers:

| Container  | Purpose                              | Address                                 |
| ---------- | ------------------------------------ | --------------------------------------- |
| `frontend` | The web app                          | http://localhost:3000                   |
| `api`      | The backend API                      | http://localhost:8000 (docs at `/docs`) |
| `worker`   | Processes sync jobs every 10 seconds | —                                       |

Open http://localhost:3000. The first visit asks you to create the one account, then you can add a repository, let it sync and start asking.

These variables change the defaults. Set them in your shell or in a `.env` file next to `docker-compose.yml`:

| Variable                 | Default                            | Purpose                                        |
| ------------------------ | ---------------------------------- | ---------------------------------------------- |
| `FRONTEND_PORT`          | `3000`                             | Port the web app is published on               |
| `FRONTEND_LMSTUDIO_HOST` | `http://host.docker.internal:1234` | LM Studio, as seen from the frontend container |

The backend's own Docker settings, such as the deploy key path, are described in [backend/README.md](backend/README.md#docker).

## Development

Each half has its own README covering local setup, configuration and tests:

- [backend/README.md](backend/README.md): the API, the worker and how search is scored
- [frontend/README.md](frontend/README.md): the app, auth and how chat is wired

```bash
cd backend && uv run pytest     # backend tests
cd frontend && npm test         # frontend tests
```

Neither suite needs the network: models, the database and the backend are mocked.

## Project layout

```
backend/
  app/                FastAPI app: routes, schemas, services, sync worker
  migrations/init.sql database schema
  tests/
frontend/
  app/                pages and the /api/chat route
  components/         UI, including chat, search and repository views
  lib/                API client, chat helpers, auth and formatting
docker-compose.yml    runs the backend and frontend together
```

## Limitations

- **One user.** MemoCore is built for a single person on a local network.
- **Chats aren't saved.** A conversation lasts until you leave the page.
- **Old versions stay indexed.** Each sync stores the new commit's chunks without removing the previous ones. Search and chat hide the duplicates, but a file you deleted from a repository can still appear in results.
- **No hosted demo.** It relies on models running on your own hardware.
