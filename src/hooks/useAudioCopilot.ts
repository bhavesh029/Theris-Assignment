"use client";

import { useState, useRef, useCallback, useEffect } from "react";

export type ConnectionStatus =
  | "idle"
  | "connecting"
  | "connected"
  | "error"
  | "closed";

export interface UseAudioCopilotReturn {
  /** Start capturing mic audio and streaming to Deepgram */
  startListening: () => Promise<void>;
  /** Stop capturing and close the Deepgram connection */
  stopListening: () => void;
  /** Current interim (partial) transcript */
  currentTranscript: string;
  /** Array of final (committed) transcript strings */
  finalTranscripts: string[];
  /** Clear all transcript history */
  clearTranscripts: () => void;
  /** WebSocket connection status */
  status: ConnectionStatus;
  /** Any error message */
  errorMessage: string | null;
}

/**
 * Custom hook that manages:
 *  1. Microphone access via getUserMedia
 *  2. Temporary Deepgram token fetching
 *  3. A native WebSocket connection to the Deepgram STT endpoint
 *  4. Interim + final transcript state
 */
export function useAudioCopilot(): UseAudioCopilotReturn {
  const [status, setStatus] = useState<ConnectionStatus>("idle");
  const [currentTranscript, setCurrentTranscript] = useState("");
  const [finalTranscripts, setFinalTranscripts] = useState<string[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const keepAliveRef = useRef<ReturnType<typeof setInterval> | null>(null);

  /** Tear down all resources */
  const cleanup = useCallback(() => {
    if (keepAliveRef.current) {
      clearInterval(keepAliveRef.current);
      keepAliveRef.current = null;
    }

    if (mediaRecorderRef.current) {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        /* already stopped */
      }
      mediaRecorderRef.current = null;
    }

    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }

    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        /* already closed */
      }
      wsRef.current = null;
    }
  }, []);

  /** Start the full pipeline */
  const startListening = useCallback(async () => {
    setErrorMessage(null);
    setStatus("connecting");

    try {
      // 1. Get mic access
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: 16000,
        },
      });
      mediaStreamRef.current = stream;

      // 2. Fetch temporary API key from our server route
      const tokenRes = await fetch("/api/deepgram");
      const { key } = await tokenRes.json();
      if (!key) throw new Error("No Deepgram key returned from server");

      // 3. Open a native WebSocket to Deepgram's STT endpoint
      const params = new URLSearchParams({
        model: "nova-2",
        language: "en",
        smart_format: "true",
        interim_results: "true",
        utterance_end_ms: "1500",
        vad_events: "true",
        punctuate: "true",
      });

      const ws = new WebSocket(
        `wss://api.deepgram.com/v1/listen?${params.toString()}`,
        ["token", key],
      );

      wsRef.current = ws;

      ws.onopen = () => {
        setStatus("connected");

        // Keep-alive every 10 s
        keepAliveRef.current = setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: "KeepAlive" }));
          }
        }, 10_000);

        // 4. Pipe mic data into the WebSocket via MediaRecorder
        const recorder = new MediaRecorder(stream, {
          mimeType: "audio/webm",
        });
        mediaRecorderRef.current = recorder;

        recorder.ondataavailable = (event) => {
          if (event.data.size > 0 && ws.readyState === WebSocket.OPEN) {
            ws.send(event.data);
          }
        };

        recorder.start(250); // send chunks every 250 ms
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);

          if (data.type === "Results") {
            const transcript =
              data.channel?.alternatives?.[0]?.transcript ?? "";

            if (data.is_final) {
              if (transcript.trim()) {
                setFinalTranscripts((prev) => [...prev, transcript.trim()]);
              }
              setCurrentTranscript("");
            } else {
              setCurrentTranscript(transcript);
            }
          }
        } catch {
          /* ignore non-JSON messages */
        }
      };

      ws.onerror = (err) => {
        console.error("Deepgram WS error:", err);
        setErrorMessage("WebSocket connection error");
        setStatus("error");
        cleanup();
      };

      ws.onclose = () => {
        setStatus("closed");
        cleanup();
      };
    } catch (err) {
      console.error("startListening error:", err);
      setErrorMessage(err instanceof Error ? err.message : String(err));
      setStatus("error");
      cleanup();
    }
  }, [cleanup]);

  /** Stop everything */
  const stopListening = useCallback(() => {
    cleanup();
    setStatus("idle");
    setCurrentTranscript("");
  }, [cleanup]);

  /** Clear transcript history */
  const clearTranscripts = useCallback(() => {
    setFinalTranscripts([]);
    setCurrentTranscript("");
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => cleanup();
  }, [cleanup]);

  return {
    startListening,
    stopListening,
    currentTranscript,
    finalTranscripts,
    clearTranscripts,
    status,
    errorMessage,
  };
}
