import { NextResponse } from "next/server";

/**
 * GET /api/deepgram
 *
 * Returns a temporary Deepgram API key for browser-side WebSocket STT.
 *
 * MVP approach: returns the server key directly.
 * In production, you'd use the Deepgram manage API to mint
 * a scoped, short-lived token.
 */
export async function GET() {
  const apiKey = process.env.DEEPGRAM_API_KEY;

  if (!apiKey) {
    return NextResponse.json(
      { error: "DEEPGRAM_API_KEY is not configured on the server." },
      { status: 500 },
    );
  }

  return NextResponse.json({ key: apiKey });
}
