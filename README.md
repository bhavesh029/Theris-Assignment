# 🧠 Theris — Voice-Native Therapist Copilot

> A real-time, voice-activated AI assistant that sits in the background of a therapy session — transcribing speech, detecting clinically relevant cues, and surfacing concise AI observations to the therapist without disrupting the session flow.

![Next.js](https://img.shields.io/badge/Next.js-16.2.9-black?logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?logo=typescript)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.x-38BDF8?logo=tailwindcss)
![Deepgram](https://img.shields.io/badge/Deepgram-Nova--2-13EF93?logo=deepgram)
![Vercel AI SDK](https://img.shields.io/badge/Vercel_AI_SDK-7.x-000?logo=vercel)

---

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [How It Works](#how-it-works)
- [API Routes](#api-routes)
- [Custom Hooks](#custom-hooks)
- [UI Components](#ui-components)
- [Trigger Phrases](#trigger-phrases)
- [Remaining Steps for Production](#remaining-steps-for-production)
- [License](#license)

---

## Overview

**Theris** is a 24-hour MVP demonstrating the architecture of a live therapy copilot. During a telehealth session, the therapist clicks "Start Session" — the system begins transcribing speech in real-time via **Deepgram Nova-2**, monitors the conversation for clinically relevant trigger phrases, and when detected, streams a concise 2-sentence AI observation from **OpenAI GPT-4o-mini** into a non-intrusive sidebar.

The assistant is designed to:
- **Never diagnose** — it surfaces patterns based on DSM criteria only
- **Flag risk** — automatically triggers when suicide or self-harm language is detected
- **Stay non-intrusive** — muted colors, no pop-ups, no alerts; the therapist controls when to look

---

## Key Features

| Feature | Description |
|---------|-------------|
| 🎙️ **Real-Time STT** | Browser microphone → Deepgram WebSocket → live transcript with interim + final results |
| 🤖 **AI Observations** | Streaming LLM responses with patient context, triggered by voice cues or manual request |
| ⚠️ **Risk Flagging** | Auto-triggers when self-harm or suicide language is detected in the transcript |
| 👤 **Patient Context** | Mock patient profiles with presenting concerns and recent session notes injected into LLM context |
| 🎨 **Dark-Mode UI** | Premium glassmorphism design with micro-animations, built for extended clinical use |
| 📡 **Streaming** | Both STT and LLM responses stream in real-time — no waiting for full responses |

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                          BROWSER                                │
│                                                                 │
│  ┌──────────┐    audio     ┌──────────────────┐                │
│  │   Mic    │─────────────▶│ useAudioCopilot  │                │
│  └──────────┘              │  (MediaRecorder)  │                │
│                            └────────┬─────────┘                │
│                                     │ WebSocket                 │
│                                     ▼                           │
│                         ┌─────────────────────┐                │
│                         │  Deepgram Nova-2    │                │
│                         │  (wss://api.dg.com) │                │
│                         └────────┬────────────┘                │
│                                  │ transcripts                  │
│                                  ▼                              │
│                     ┌──────────────────────┐                   │
│                     │ useCopilotTriggers   │                   │
│                     │ (phrase detection)    │                   │
│                     └──────────┬───────────┘                   │
│                                │ POST /api/chat                 │
│                                ▼                                │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │                    React UI                              │   │
│  │  ┌─────────────────────┐  ┌──────────────────────────┐  │   │
│  │  │  Video + Transcript │  │   Copilot Sidebar        │  │   │
│  │  │  + Control Bar      │  │   (Suggestion Cards)     │  │   │
│  │  └─────────────────────┘  └──────────────────────────┘  │   │
│  └─────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                       SERVER (Next.js)                          │
│                                                                 │
│  GET /api/deepgram ──▶ Returns Deepgram API key for browser    │
│                                                                 │
│  POST /api/chat ─────▶ Vercel AI SDK streamText ──▶ OpenAI    │
│                        (system prompt + patient context +       │
│                         transcript → streamed observation)      │
└─────────────────────────────────────────────────────────────────┘
```

---

## Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Framework** | Next.js 16 (App Router) | Full-stack React framework |
| **Language** | TypeScript 5 | Type safety |
| **Styling** | Tailwind CSS 4 | Utility-first styling |
| **Speech-to-Text** | Deepgram Nova-2 | Real-time transcription via WebSocket |
| **LLM** | OpenAI GPT-4o-mini | Clinical observations |
| **AI SDK** | Vercel AI SDK 7 | Streaming LLM integration |
| **Icons** | Lucide React | UI iconography |

---

## Project Structure

```
theris-assignment/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── deepgram/
│   │   │   │   └── route.ts        # GET — returns Deepgram API key
│   │   │   └── chat/
│   │   │       └── route.ts        # POST — streams LLM observations
│   │   ├── globals.css              # Design system (dark mode, animations)
│   │   ├── layout.tsx               # Root layout with Inter font + SEO
│   │   ├── page.tsx                 # Main UI (video, transcript, sidebar)
│   │   └── favicon.ico
│   ├── hooks/
│   │   ├── useAudioCopilot.ts       # Mic → Deepgram WebSocket → transcripts
│   │   └── useCopilotTriggers.ts    # Trigger detection → LLM streaming
│   └── lib/
│       └── mockData.ts              # Mock patient profiles
├── .env.local                       # API keys (not committed)
├── package.json
├── tsconfig.json
├── tailwind.config.ts
├── next.config.ts
└── README.md
```

---

## Getting Started

### Prerequisites

- **Node.js** ≥ 20.x
- **npm** ≥ 10.x
- A [Deepgram](https://console.deepgram.com/) API key (free tier available)
- An [OpenAI](https://platform.openai.com/) API key

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/your-username/theris-assignment.git
cd theris-assignment

# 2. Install dependencies
npm install

# 3. Set up environment variables
cp .env.local.example .env.local
# Then edit .env.local with your actual keys (see below)

# 4. Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Usage

1. Click **Start Session** — grant microphone access when prompted
2. Speak naturally — the live transcript appears in real-time
3. Say a **trigger phrase** (e.g., "any flags", "patient history") to get an AI observation
4. Or click the **Get Observation** button in the control bar
5. Observations stream into the **Copilot Sidebar** as suggestion cards
6. Click **End Session** to stop recording

---

## Environment Variables

Create a `.env.local` file in the project root:

```env
# Deepgram API key for real-time speech-to-text
DEEPGRAM_API_KEY=your_deepgram_api_key_here

# OpenAI API key for LLM observations (used by @ai-sdk/openai)
OPENAI_API_KEY=your_openai_api_key_here
```

| Variable | Required | Description |
|----------|----------|-------------|
| `DEEPGRAM_API_KEY` | ✅ | Your Deepgram API key from [console.deepgram.com](https://console.deepgram.com/) |
| `OPENAI_API_KEY` | ✅ | Your OpenAI API key from [platform.openai.com](https://platform.openai.com/) |

> ⚠️ **Never commit `.env.local` to version control.** It's already in `.gitignore`.

---

## How It Works

### 1. Session Start
When the therapist clicks "Start Session":
- The browser requests microphone access (`getUserMedia`)
- The hook fetches a Deepgram API key from `GET /api/deepgram`
- A WebSocket connection opens to `wss://api.deepgram.com/v1/listen` with Nova-2 model settings
- A `MediaRecorder` captures audio chunks every 250ms and pipes them to the WebSocket

### 2. Real-Time Transcription
Deepgram sends back two types of transcript results:
- **Interim results** — shown in the transcript view in italics (constantly updating)
- **Final results** — committed to the `finalTranscripts` array (permanent)

### 3. Trigger Detection
The `useCopilotTriggers` hook watches the `finalTranscripts` array. When new entries contain a trigger phrase:
- It constructs a payload with the last ~40 transcript entries + patient context
- Sends a `POST /api/chat` request
- The LLM response streams back character-by-character into a suggestion card

### 4. Risk Auto-Triggering
If phrases like "suicide", "self-harm", or "kill myself" appear in the transcript, the system **automatically** triggers an LLM observation without requiring the therapist to say a trigger phrase.

---

## API Routes

### `GET /api/deepgram`

Returns a Deepgram API key for the browser to establish a WebSocket connection.

**Response:**
```json
{ "key": "dg_xxxxxxxxxxxxxxxx" }
```

### `POST /api/chat`

Streams an AI observation based on transcript + patient context.

**Request Body:**
```json
{
  "messages": [{ "role": "user", "content": "..." }],
  "transcript": "Full recent transcript text...",
  "patientData": {
    "name": "Maya Rodriguez",
    "age": 34,
    "presentingConcerns": ["..."],
    "recentSessionNotes": ["..."]
  }
}
```

**Response:** Streaming text (`text/plain`) — the LLM observation.

**System Prompt Behavior:**
- Surfaces patterns based on DSM criteria
- Never diagnoses
- Outputs 2-sentence observations
- Flags risk with ⚠️ RISK FLAG label

---

## Custom Hooks

### `useAudioCopilot()`

Manages the full mic → Deepgram → transcript pipeline.

| Return Value | Type | Description |
|-------------|------|-------------|
| `startListening()` | `() => Promise<void>` | Starts mic capture + WebSocket |
| `stopListening()` | `() => void` | Stops everything and cleans up |
| `currentTranscript` | `string` | Current interim (partial) result |
| `finalTranscripts` | `string[]` | Array of committed transcript strings |
| `clearTranscripts()` | `() => void` | Clears all transcript history |
| `status` | `ConnectionStatus` | `idle` · `connecting` · `connected` · `error` · `closed` |
| `errorMessage` | `string \| null` | Error description if status is `error` |

### `useCopilotTriggers(finalTranscripts, patient)`

Monitors transcripts for trigger phrases and streams LLM observations.

| Return Value | Type | Description |
|-------------|------|-------------|
| `suggestions` | `Suggestion[]` | Array of AI observation cards |
| `isProcessing` | `boolean` | Whether an LLM request is in-flight |
| `triggerManually()` | `() => void` | Manually request an observation |
| `clearSuggestions()` | `() => void` | Clear all suggestion cards |

---

## UI Components

The UI is composed of these sections in `page.tsx`:

| Component | Description |
|-----------|-------------|
| **Header** | App branding, patient selector dropdown, connection status badge |
| **StatusBadge** | Color-coded status indicator (Ready / Connecting / Listening / Error) |
| **TranscriptView** | Auto-scrolling pane with final + interim transcript display |
| **ControlBar** | Start/End Session button, manual trigger, error display, segment counter |
| **CopilotSidebar** | Patient summary card + scrollable list of suggestion cards |
| **SuggestionCard** | Individual AI observation with streaming animation, risk flag styling, timestamps |

### Design System (`globals.css`)

- **Color palette:** Deep indigo accents on near-black surfaces
- **Animations:** `pulse-ring` (listening indicator), `shimmer` (loading skeleton), `fade-in-up` (card entrance), `glow-pulse` (accent glow)
- **Glass cards:** Semi-transparent surfaces with subtle borders and backdrop blur

---

## Trigger Phrases

### Standard Triggers (therapist-initiated)
| Phrase | Description |
|--------|-------------|
| "patient history" | Request context review |
| "any flags" | Ask for flagged patterns |
| "what does the system think" | General observation request |
| "copilot" | Direct copilot invocation |
| "any patterns" | Pattern detection request |
| "risk assessment" | Risk evaluation |
| "observations" | General observation |
| "what do you see" | Observation request |
| "analyze" | Analysis request |
| "help me understand" | Understanding request |

### Risk Auto-Triggers (immediate)
| Phrase | Action |
|--------|--------|
| "suicide" | ⚠️ Automatic risk observation |
| "self-harm" | ⚠️ Automatic risk observation |
| "kill myself" | ⚠️ Automatic risk observation |
| "end my life" | ⚠️ Automatic risk observation |
| "hurt myself" | ⚠️ Automatic risk observation |
| "not worth living" | ⚠️ Automatic risk observation |

---

## Remaining Steps for Production

The current MVP demonstrates architectural competence on the happy path. Below is what would be needed to make this a **production-ready** system:

### 🔒 Security & Auth
- [ ] **Scoped Deepgram Tokens** — Use the Deepgram manage API to mint short-lived, scoped tokens instead of returning the raw API key
- [ ] **Authentication** — Add therapist login (e.g., NextAuth.js / Clerk) to protect API routes and session data
- [ ] **HIPAA Compliance** — Encrypt transcripts at rest, add audit logging, sign a BAA with API providers, ensure data residency

### 💾 Data Persistence
- [ ] **Database Integration** — Replace mock patient data with a real database (PostgreSQL / Prisma)
- [ ] **Session Recording** — Persist transcripts and AI observations per session for later review
- [ ] **Patient Management CRUD** — Full create/read/update/delete for patient profiles
- [ ] **Session History** — Browse and search past sessions and their observations

### 🎥 Telehealth Video
- [ ] **Video Integration** — Replace the placeholder with actual WebRTC video (e.g., Daily.co, Twilio, LiveKit)
- [ ] **Screen Sharing** — Allow therapist to share assessment tools on screen
- [ ] **Recording Consent** — Implement patient consent flow before recording starts

### 🧠 AI & Clinical Quality
- [ ] **Prompt Engineering** — Refine the system prompt with clinical advisors for accuracy
- [ ] **Multi-Turn Context** — Maintain conversation history across multiple triggers within a session
- [ ] **Configurable Triggers** — Let therapists customize which phrases trigger observations
- [ ] **Model Selection** — Support switching between OpenAI, Anthropic, or local models
- [ ] **Observation Rating** — Allow therapists to rate suggestions (thumbs up/down) for fine-tuning

### 🎨 UI/UX Enhancements
- [ ] **Responsive Design** — Mobile/tablet layout for on-the-go use
- [ ] **Keyboard Shortcuts** — Quick keys for start/stop session, manual trigger
- [ ] **Accessibility** — ARIA labels, screen reader support, high contrast mode
- [ ] **Notification Sounds** — Optional subtle audio cue when a risk flag is generated
- [ ] **Session Timer** — Display elapsed session time
- [ ] **Transcript Search** — Search within the current session's transcript
- [ ] **Export** — Export transcripts and observations as PDF/CSV

### 🧪 Testing & Quality
- [ ] **Unit Tests** — Jest/Vitest tests for hooks, trigger detection logic, and API routes
- [ ] **Integration Tests** — Playwright/Cypress E2E tests for the full session flow
- [ ] **Error Boundaries** — React error boundaries for graceful failure handling
- [ ] **Loading States** — Skeleton loaders for initial page load

### 🚀 Deployment & DevOps
- [ ] **Vercel Deployment** — Deploy to Vercel with environment variable configuration
- [ ] **CI/CD Pipeline** — GitHub Actions for lint, type-check, test, and deploy
- [ ] **Monitoring** — Error tracking (Sentry), analytics, and uptime monitoring
- [ ] **Rate Limiting** — Protect API routes from abuse

---

## Scripts

```bash
npm run dev      # Start development server
npm run build    # Production build
npm run start    # Start production server
npm run lint     # Run ESLint
```

---

## License

This project is a private assignment submission. All rights reserved.
