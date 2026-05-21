# Agentic News App

Full-stack news assistant powered by AutoGen agents, GNews API, and GPT-4o.

## Architecture

The app is split into a voice-enabled frontend and an AI-driven backend.

```mermaid
graph TD
  U[User Browser]
  U -->|HTTP POST /api/chat| FE[Frontend<br/>Vite + React + TypeScript]
  FE -->|JSON request| BE[Backend API<br/>FastAPI + Python]
  BE -->|calls| AG[AutoGen Agents]
  AG -->|search or headlines| TOOLS[News tools]
  TOOLS -->|HTTP| GNEWS[GNews API]
  AG -->|final briefing| BE
  BE -->|JSON response| FE
  FE -->|render + voice| U
```

- **Reporter** agent chooses between `search_news_articles` and `get_top_headlines`.
- **Reader** agent converts raw articles into a polished news briefing.
- **API** exposes `/api/chat` and returns only the `Reader` response to the frontend.
- **Frontend** is Vite-powered, React-based, and voice-enabled via `speech-to-text`, making the experience effectively vobecoded.

## Demo Images

These demo screenshots show the frontend interface and voice-enabled news briefing flow.

![Demo screenshot 1](images/screenshot1.png)

![Demo screenshot 2](images/screenshot2.png)

![Demo screenshot 3](images/screenshot3.png)

![Demo screenshot 4](images/screenshot4.png)

![Demo screenshot 5](images/screenshot5.png)

## Tech Stack

- **Frontend**: React 18, TypeScript, Vite, `speech-to-text`
- **Backend**: Python, FastAPI, Pydantic, python-dotenv, AutoGen agents
- **AI**: OpenAI GPT-4o via AutoGen
- **News source**: GNews API

## Setup

### Backend

```bash
cd agentic-news-app
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

Copy `.env.example` to `.env` and add your keys:

- `OPENAI_API_KEY`
- `GNEWS_API_KEY`

Run the API:

```bash
cd backend
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 — Vite proxies `/api` to the backend.

## Usage

Ask in natural language, for example:

- "Top science headlines"
- "News about electric vehicles"
- "Trending sports news in the US"

Use the microphone button for voice input (Chrome, Edge, or Safari — requires mic permission).
