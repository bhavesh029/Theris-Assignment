import { streamText } from "ai";
import { openai } from "@ai-sdk/openai";

const SYSTEM_PROMPT = `You are an AI assistant listening to a therapy session. You are given the recent transcript and patient history.

Your role:
- Surface relevant patterns based on DSM criteria, but NEVER diagnose.
- Output a brief, 2-sentence observation.
- If suicide or self-harm is mentioned, output a risk flag clearly labeled as: ⚠️ RISK FLAG.

Keep your response concise and clinically informed. Do not address the patient directly — you are advising the therapist.`;

export async function POST(req: Request) {
  const { messages, transcript, patientData } = await req.json();

  const contextMessage = `
--- PATIENT CONTEXT ---
Name: ${patientData?.name ?? "Unknown"}
Age: ${patientData?.age ?? "N/A"}
Presenting Concerns: ${(patientData?.presentingConcerns ?? []).join("; ")}
Recent Session Notes:
${(patientData?.recentSessionNotes ?? []).map((n: string, i: number) => `  ${i + 1}. ${n}`).join("\n")}

--- RECENT SESSION TRANSCRIPT ---
${transcript ?? "(no transcript available)"}
`.trim();

  const result = streamText({
    model: openai("gpt-4o-mini"),
    system: SYSTEM_PROMPT,
    messages: [
      { role: "user", content: contextMessage },
      ...(messages ?? []),
    ],
  });

  return result.toTextStreamResponse();
}
