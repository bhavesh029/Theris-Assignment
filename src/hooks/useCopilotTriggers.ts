"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import type { PatientProfile } from "@/lib/mockData";

export interface Suggestion {
  id: string;
  content: string;
  timestamp: Date;
  triggerPhrase: string;
  isStreaming: boolean;
}

/** Phrases that trigger an LLM observation */
const TRIGGER_PHRASES = [
  "patient history",
  "any flags",
  "what does the system think",
  "copilot",
  "any patterns",
  "risk assessment",
  "observations",
  "what do you see",
  "analyze",
  "help me understand",
  // Risk-related auto-triggers
  "suicide",
  "self-harm",
  "kill myself",
  "end my life",
  "hurt myself",
  "not worth living",
];

/** Auto-trigger: risk-related phrases that should immediately invoke the LLM */
const RISK_PHRASES = [
  "suicide",
  "self-harm",
  "kill myself",
  "end my life",
  "hurt myself",
  "not worth living",
];

export interface UseCopilotTriggersReturn {
  suggestions: Suggestion[];
  isProcessing: boolean;
  /** Manually trigger an observation (e.g. from a button click) */
  triggerManually: () => void;
  clearSuggestions: () => void;
}

export function useCopilotTriggers(
  finalTranscripts: string[],
  patient: PatientProfile | null,
): UseCopilotTriggersReturn {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const lastCheckedIndexRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);

  /** Build transcript string from the last ~5 minutes worth of entries */
  const getRecentTranscript = useCallback((): string => {
    // Take the last 40 entries as a rough "5 minutes" proxy
    return finalTranscripts.slice(-40).join(" ");
  }, [finalTranscripts]);

  /** Submit context to the chat API and stream the response */
  const submitToLLM = useCallback(
    async (triggerPhrase: string) => {
      if (!patient || isProcessing) return;

      // Abort any in-flight request
      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      const suggestionId = `sug-${Date.now()}`;
      const newSuggestion: Suggestion = {
        id: suggestionId,
        content: "",
        timestamp: new Date(),
        triggerPhrase,
        isStreaming: true,
      };

      setSuggestions((prev) => [newSuggestion, ...prev]);
      setIsProcessing(true);

      try {
        const transcript = getRecentTranscript();

        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            messages: [
              {
                role: "user",
                content: `The therapist (or transcript) triggered on: "${triggerPhrase}". Please provide your observation.`,
              },
            ],
            transcript,
            patientData: patient,
          }),
          signal: controller.signal,
        });

        if (!res.ok) throw new Error(`Chat API error: ${res.status}`);

        const reader = res.body?.getReader();
        if (!reader) throw new Error("No response body");

        const decoder = new TextDecoder();
        let accumulated = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          accumulated += decoder.decode(value, { stream: true });

          setSuggestions((prev) =>
            prev.map((s) =>
              s.id === suggestionId ? { ...s, content: accumulated } : s,
            ),
          );
        }

        // Mark streaming complete
        setSuggestions((prev) =>
          prev.map((s) =>
            s.id === suggestionId ? { ...s, isStreaming: false } : s,
          ),
        );
      } catch (err) {
        if ((err as Error).name === "AbortError") return;

        setSuggestions((prev) =>
          prev.map((s) =>
            s.id === suggestionId
              ? {
                  ...s,
                  content: `⚠️ Error: ${(err as Error).message}`,
                  isStreaming: false,
                }
              : s,
          ),
        );
      } finally {
        setIsProcessing(false);
      }
    },
    [patient, isProcessing, getRecentTranscript],
  );

  /** Monitor new transcripts for trigger phrases */
  useEffect(() => {
    if (finalTranscripts.length <= lastCheckedIndexRef.current) return;

    const newEntries = finalTranscripts.slice(lastCheckedIndexRef.current);
    lastCheckedIndexRef.current = finalTranscripts.length;

    const combinedNew = newEntries.join(" ").toLowerCase();

    // Check for risk phrases first (auto-trigger)
    for (const phrase of RISK_PHRASES) {
      if (combinedNew.includes(phrase)) {
        submitToLLM(phrase);
        return;
      }
    }

    // Check for standard trigger phrases
    for (const phrase of TRIGGER_PHRASES) {
      if (combinedNew.includes(phrase)) {
        submitToLLM(phrase);
        return;
      }
    }
  }, [finalTranscripts, submitToLLM]);

  /** Manual trigger */
  const triggerManually = useCallback(() => {
    submitToLLM("manual observation request");
  }, [submitToLLM]);

  /** Clear suggestions */
  const clearSuggestions = useCallback(() => {
    setSuggestions([]);
  }, []);

  return {
    suggestions,
    isProcessing,
    triggerManually,
    clearSuggestions,
  };
}
