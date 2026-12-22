# BriefReady

BriefReady helps turn a vague client request into a clearer project starting point. Paste up to 4,000 characters and the app identifies confirmed, unclear, and missing details, with source quotes, client questions, a draft brief, and a checklist. The draft brief and checklist use confirmed details only.

The client is an Angular standalone app styled with Tailwind CSS. The server is a Node.js/Express API that validates analysis results and can use Gemini or rule-based analysis. There is no database.

## Architecture

```text
Angular frontend
    -> POST /api/analyse { "text": "..." }
    -> Gemini analysis (text is sent inside <client_request> tags)
    -> quote validator: checks evidence and rebuilds the brief/checklist
    -> JSON response

If Gemini fails or returns invalid output twice:
    -> rule-based analysis
    -> the same quote validator
    -> JSON response with meta.usedAI=false and a fallback warning
```

The API also checks the input length, accepts JSON request bodies up to 20 KB, and limits `/api` requests to 30 per minute. CORS allows the exact origin configured in `FRONTEND_URL`.

## Requirements

- Node.js 22.12 or newer
- npm
- A Gemini API key and a Gemini model ID for AI-powered analysis (optional when using the fallback)

## Setup

Run the server and client in separate terminals. Commands below assume you start in the project root.

### Server

```powershell
cd server
npm install
Copy-Item .env.example .env
```

On macOS/Linux, use `cp .env.example .env` instead of `Copy-Item`.

Edit `server/.env`:

```dotenv
PORT=3000
FRONTEND_URL=http://localhost:4200
GEMINI_API_KEY=your-gemini-api-key
GEMINI_MODEL=your-gemini-model-id
```

Use a model ID available to your Gemini API account. Keep the key private and do not commit `.env`. Start the server from the `server/` directory:

```powershell
npm start
```

The server listens on `http://localhost:3000`. Check it at `http://localhost:3000/health`; a healthy server returns `{"ok":true}`.

### Client

In another terminal:

```powershell
cd client
npm install
npm start
```

Open `http://localhost:4200`. The development client uses `http://localhost:3000` as its API base URL (`client/src/environments/environment.ts`). If you change the server port, update that URL and `PORT` to match. `FRONTEND_URL` must match the browser's client origin exactly.

## Testing

Run the server tests:

```powershell
cd server
npm test
```

Run the client tests and production build:

```powershell
cd client
npm test -- --watch=false
npm run build
```

## Try the rule-based fallback

The fallback is used automatically when Gemini cannot be called or returns invalid output twice.

1. Stop the server if it is already running.
2. In PowerShell, from `server/`, start it with an empty API key:

   ```powershell
   $env:GEMINI_API_KEY = ''
   npm start
   ```

   The app checks for the key before calling Gemini, so an empty key immediately selects the fallback. `GEMINI_MODEL` can remain configured.
3. Submit a request in the client, such as `Build a modern website quickly.` The results show **Basic analysis only (AI unavailable).** and `meta.usedAI` is `false`.

To restore AI analysis, stop this server process and start a fresh terminal with a valid `GEMINI_API_KEY` in `server/.env`.

## Privacy

BriefReady's server does not log or persist submitted request text, and it has no database. When Gemini analysis is available, the request text is sent to Google's Gemini API for analysis; review Google's terms and privacy practices for that service. Saved briefs, including edits, are stored only in the user's browser's `localStorage` on that device. Clearing browser data removes them.

## AI disclosure

BriefReady uses **Google Gemini** through `@google/genai`. The model ID is selected at runtime by `GEMINI_MODEL` in `server/.env`; this repository does not pin a single Gemini model ID. The configured value is the model used by a particular installation or demo.

An AI coding assistant helped write parts of the project's code. The project team remains responsible for reviewing and testing the implementation.
