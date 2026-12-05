# BriefReady — AI-Powered Project Scoping Assistant

BriefReady converts vague, informal client messages into structured, actionable project requirements, risk assessments, editable project briefs, deliverables checklists, prioritized clarification questions, and human-approved follow-up diffs.

## Tech Stack
- **Frontend:** React 18, Vite, Tailwind CSS v4, React Router, Lucide Icons
- **Backend:** Node.js, Express.js, Zod, JWT + bcryptjs
- **Database:** MongoDB via Mongoose (with optional `mongodb-memory-server` fallback for local testing)
- **AI:** Server-side structured JSON integration for Google Gemini (free tier) or Groq (free tier), plus an honest **Demo Mode** fallback when no API key is configured

## Features Implemented
1. **Requirement Extraction & Classification**: Separates `CONFIRMED`, `UNCLEAR`, and `MISSING` requirements without presenting AI assumptions as confirmed client requirements.
2. **Color-Coded Source Highlighting**: Side-by-side original request highlighting (Green = Confirmed, Yellow = Unclear, Red = Missing) with interactive phrase selection explaining why items need clarification.
3. **Risk Detector**: Flags scope, deadline, complexity, dependency, and resource risks grounded in client inputs.
4. **Feasibility Checker**: Evaluates achievability from provided time, team, skills, tools, and constraints, with an explicit AI-assessment disclaimer.
5. **Editable Project Brief & Deliverables Checklist**: Edit all brief sections, choose which requirements are included, export Markdown, and track checklist completion progress.
6. **Optional Improvement Suggestions**: Clearly separated from confirmed client requirements.
7. **Client Question Generator**: Prioritized questions + copy-ready professional client message.
8. **Client Response Comparison & History**: Paste follow-up replies, inspect proposed diffs (Newly Confirmed, Modified, Added, Removed, Unresolved), approve or reject each change manually, and preserve snapshots in Project History.

## Local Setup

### 1. Backend Setup
```powershell
cd backend
npm.cmd install
copy .env.example .env
```
Configure `backend/.env`:
- **MongoDB (Free Tier):** Paste your [MongoDB Atlas](https://www.mongodb.com/atlas) M0 connection string into `MONGODB_URI`, or set `USE_IN_MEMORY_DB_FALLBACK=true` for zero-setup local testing.
- **LLM API Key (Optional / Free Tier):**
  - **Google Gemini:** Get a free key from [Google AI Studio](https://aistudio.google.com/apikey) and set `GEMINI_API_KEY=...`
  - **Groq:** Or get a free key from [Groq Console](https://console.groq.com/keys) and set `GROQ_API_KEY=...`
  - If neither key is set, BriefReady runs in **Demo Mode** and clearly labels results as Demo Mode.

Start the backend:
```powershell
npm.cmd run dev
```

Run backend integration tests:
```powershell
npm.cmd test
```

### 2. Frontend Setup
```powershell
cd frontend
npm.cmd install
npm.cmd run dev
```
Open `http://localhost:5173` in your browser.
