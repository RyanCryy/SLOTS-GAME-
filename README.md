# Speech to Text App

A full-stack speech-to-text web app built with:
- **React** (frontend)
- **Express / Node.js** (backend)
- **OpenAI Whisper** (transcription)
- **Supabase** (Postgres database for storing transcriptions)

---

## Project structure

```
.
├── client/          # React app
├── server/          # Express API
└── supabase/
    └── schema.sql   # Database schema
```

---

## Setup

### 1. Supabase

1. Create a free project at [supabase.com](https://supabase.com)
2. Open the **SQL Editor** and run the contents of `supabase/schema.sql`
3. Copy your **Project URL** and **anon/public key** from *Settings → API*

### 2. OpenAI

Get an API key from [platform.openai.com](https://platform.openai.com/api-keys).

### 3. Server

```bash
cd server
cp .env.example .env
# Fill in SUPABASE_URL, SUPABASE_ANON_KEY, OPENAI_API_KEY in .env
npm install
npm run dev
```

The server runs on `http://localhost:5000`.

### 4. Client

```bash
cd client
npm install
npm start
```

The React app runs on `http://localhost:3000` and proxies `/api` requests to the server.

---

## How it works

1. User clicks the mic button → browser records audio via `MediaRecorder`
2. On stop, the audio blob is POSTed to `POST /api/transcribe`
3. The server sends the audio to OpenAI Whisper and gets back text
4. The text is saved to Supabase and returned to the client
5. The UI shows the transcription and updates the history list

---

## API endpoints

| Method | Path | Description |
|--------|------|-------------|
| `GET`  | `/api/health` | Health check |
| `POST` | `/api/transcribe` | Upload audio, returns transcription |
| `GET`  | `/api/transcriptions` | List all transcriptions |
| `DELETE` | `/api/transcriptions/:id` | Delete a transcription |
