# Project Context: Voice-Native Therapist Copilot (MVP)
You are an expert Senior Full Stack Engineer. We are building a time-boxed, 24-hour MVP of a live, voice-activated assistant that sits in the background of a therapy session. 

Our constraints: 
- Strictly use a Next.js (App Router) monolith. Do not spin up a separate backend server.
- Focus purely on the happy path to demonstrate architectural competence.
- Use TypeScript and Tailwind CSS.
- Use @deepgram/sdk for real-time transcription from the browser mic.
- Use the Vercel AI SDK (ai) for streaming LLM responses.

Please execute this implementation plan step-by-step. Stop and ask for my confirmation after completing each phase before moving to the next.

## Phase 1: Scaffold & Mock Data
1. Ensure the Next.js App Router environment is set up with Tailwind CSS and TypeScript.
2. Install the necessary dependencies: `@deepgram/sdk`, `ai`, `@ai-sdk/openai` (or `@ai-sdk/anthropic`), and `lucide-react` for icons.
3. Create a file `lib/mockData.ts`. Inside it, create an array of 2 mock patient profiles (include fields for id, name, age, presenting concerns, and recent session notes). Export a function to fetch the active patient.

## Phase 2: Deepgram STT (Speech-to-Text) Pipeline
1. Create a server route at `app/api/deepgram/route.ts`. This route should securely fetch a temporary, short-lived API token from the Deepgram API using a server-side environment variable `DEEPGRAM_API_KEY`. Return this token to the client.
2. Create a custom React hook `hooks/useAudioCopilot.ts`. This hook must:
   - Handle requesting microphone permissions using `navigator.mediaDevices.getUserMedia`.
   - Fetch the temporary token from our API route.
   - Initialize a Deepgram WebSocket connection using `@deepgram/sdk`'s `createClient`.
   - Maintain state for the `currentTranscript` (interim results) and an array of `finalTranscripts`.
   - Expose functions to start and stop listening, and expose the connection status.

## Phase 3: The Trigger & Vercel AI SDK Integration
1. Create an API route at `app/api/chat/route.ts`. Use the Vercel AI SDK to handle a POST request.
   - Extract `messages`, `transcript`, and `patientData` from the request body.
   - Construct a strict system prompt: "You are an AI assistant listening to a therapy session. You are given the recent transcript and patient history. Surface relevant patterns based on DSM criteria, but NEVER diagnose. Output a brief, 2-sentence observation. If suicide or self-harm is mentioned, output a risk flag."
   - Stream the response back using `streamText`.
2. Update the `hooks/useAudioCopilot.ts` hook:
   - Monitor the `finalTranscripts` array. 
   - Write a simple regex or string inclusion check for trigger phrases (e.g., "patient history", "any flags", "what does the system think").
   - When a trigger phrase is detected, use the Vercel AI SDK's `useChat` hook to automatically submit a hidden message containing the last 5 minutes of transcript strings and the mock patient data.

## Phase 4: The UI Layout
1. In `app/page.tsx`, build a clean, dark-mode focused UI with two main sections.
2. **Main Content Area (Left):** - A placeholder for a telehealth video feed (just a dark gray box with a camera icon).
   - A subtle, scrolling text area below the video showing the live Deepgram transcript.
   - A simple control bar with a "Start Session" button that toggles the microphone.
3. **Copilot Sidebar (Right):**
   - Render the streaming LLM suggestions as distinct, clean "Suggestion Cards".
   - Include a visual indicator (like a pulsing dot) when the system is actively listening or processing an LLM response.
   - Ensure the styling is non-intrusive (muted colors, no popups, no alerts) to meet the "without disrupting session flow" requirement.

Please begin with Phase 1.