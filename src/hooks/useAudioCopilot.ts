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
  /** Enable system/speaker audio capture (requires screen share prompt) */
  enableSpeakerCapture: () => Promise<void>;
  /** Disable system/speaker audio capture */
  disableSpeakerCapture: () => void;
  /** Whether system audio is currently being captured */
  isSpeakerCaptureActive: boolean;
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
 *  1. Microphone access via getUserMedia (therapist input)
 *  2. System audio capture via getDisplayMedia (patient output from speakers)
 *  3. Audio mixing via Web Audio API (AudioContext + MediaStreamDestination)
 *  4. Temporary Deepgram token fetching
 *  5. A native WebSocket connection to the Deepgram STT endpoint
 *  6. Interim + final transcript state
 */
export function useAudioCopilot(): UseAudioCopilotReturn {
  const [status, setStatus] = useState<ConnectionStatus>("idle");
  const [currentTranscript, setCurrentTranscript] = useState("");
  const [finalTranscripts, setFinalTranscripts] = useState<string[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSpeakerCaptureActive, setIsSpeakerCaptureActive] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const speakerStreamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const keepAliveRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Web Audio API refs for mixing mic + speaker audio
  const audioContextRef = useRef<AudioContext | null>(null);
  const micSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const speakerSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const destinationRef = useRef<MediaStreamAudioDestinationNode | null>(null);

  /** Clean up speaker audio resources only */
  const cleanupSpeaker = useCallback(() => {
    if (speakerSourceRef.current) {
      try {
        speakerSourceRef.current.disconnect();
      } catch {
        /* already disconnected */
      }
      speakerSourceRef.current = null;
    }

    if (speakerStreamRef.current) {
      speakerStreamRef.current.getTracks().forEach((t) => t.stop());
      speakerStreamRef.current = null;
    }

    setIsSpeakerCaptureActive(false);
  }, []);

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

    // Clean up mic source
    if (micSourceRef.current) {
      try {
        micSourceRef.current.disconnect();
      } catch {
        /* already disconnected */
      }
      micSourceRef.current = null;
    }

    // Clean up speaker
    cleanupSpeaker();

    // Close audio context
    if (audioContextRef.current) {
      try {
        audioContextRef.current.close();
      } catch {
        /* already closed */
      }
      audioContextRef.current = null;
      destinationRef.current = null;
    }

    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }

    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        /* already closed */
      }
      wsRef.current = null;
    }
  }, [cleanupSpeaker]);

  /**
   * Create or get the AudioContext and MediaStreamDestination
   * used to mix multiple audio inputs into a single stream.
   */
  const getOrCreateMixer = useCallback((): {
    ctx: AudioContext;
    destination: MediaStreamAudioDestinationNode;
  } => {
    if (audioContextRef.current && destinationRef.current) {
      return { ctx: audioContextRef.current, destination: destinationRef.current };
    }

    const ctx = new AudioContext({ sampleRate: 16000 });
    const destination = ctx.createMediaStreamDestination();
    audioContextRef.current = ctx;
    destinationRef.current = destination;

    return { ctx, destination };
  }, []);

  /**
   * Rebuild the MediaRecorder to use the current mixed output stream.
   * Called whenever speaker audio is added/removed while session is active.
   */
  const rebuildRecorder = useCallback(
    (mixedStream: MediaStream, ws: WebSocket) => {
      // Stop the current recorder if it exists
      if (mediaRecorderRef.current) {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          /* already stopped */
        }
      }

      const recorder = new MediaRecorder(mixedStream, {
        mimeType: "audio/webm",
      });
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0 && ws.readyState === WebSocket.OPEN) {
          ws.send(event.data);
        }
      };

      recorder.start(250);
    },
    [],
  );

  /** Start the full pipeline */
  const startListening = useCallback(async () => {
    setErrorMessage(null);
    setStatus("connecting");

    try {
      // 1. Get mic access
      const micStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: 16000,
        },
      });
      micStreamRef.current = micStream;

      // 2. Set up the audio mixer (mic-only initially)
      const { ctx, destination } = getOrCreateMixer();
      const micSource = ctx.createMediaStreamSource(micStream);
      micSource.connect(destination);
      micSourceRef.current = micSource;

      // The mixed output stream that the recorder will use
      const mixedStream = destination.stream;

      // 3. Fetch temporary API key from our server route
      const tokenRes = await fetch("/api/deepgram");
      const { key } = await tokenRes.json();
      if (!key) throw new Error("No Deepgram key returned from server");

      // 4. Open a native WebSocket to Deepgram's STT endpoint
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

        // 5. Pipe mixed audio into the WebSocket via MediaRecorder
        rebuildRecorder(mixedStream, ws);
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
  }, [cleanup, getOrCreateMixer, rebuildRecorder]);

  /**
   * Enable system/speaker audio capture.
   * Uses getDisplayMedia to capture output audio from the system
   * (what's coming through speakers/earphones — i.e., the remote patient's voice).
   * The speaker audio is mixed into the existing Deepgram stream.
   */
  const enableSpeakerCapture = useCallback(async () => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      setErrorMessage("Start a session first before enabling speaker capture");
      return;
    }

    try {
      // Request screen share WITH system audio
      // The user must select a tab/window and check "Share system audio"
      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        audio: true,
        video: true, // Required by some browsers, but we only use the audio track
      });

      // We only need the audio tracks, stop video to save resources
      displayStream.getVideoTracks().forEach((t) => t.stop());

      const audioTracks = displayStream.getAudioTracks();
      if (audioTracks.length === 0) {
        throw new Error(
          'No system audio captured. Please make sure to check "Share system audio" when prompted.',
        );
      }

      speakerStreamRef.current = displayStream;

      // Create an audio-only stream from the remaining audio tracks
      const audioOnlyStream = new MediaStream(audioTracks);

      // Mix speaker audio into the existing AudioContext
      const { ctx, destination } = getOrCreateMixer();
      const speakerSource = ctx.createMediaStreamSource(audioOnlyStream);
      speakerSource.connect(destination);
      speakerSourceRef.current = speakerSource;

      // Rebuild the recorder to pick up the newly mixed stream
      rebuildRecorder(destination.stream, wsRef.current);

      setIsSpeakerCaptureActive(true);

      // Listen for the browser's "stop sharing" button
      audioTracks[0].addEventListener("ended", () => {
        cleanupSpeaker();
        // Rebuild recorder with mic-only stream
        if (destinationRef.current && wsRef.current) {
          rebuildRecorder(destinationRef.current.stream, wsRef.current);
        }
      });
    } catch (err) {
      console.error("enableSpeakerCapture error:", err);
      const message =
        err instanceof Error ? err.message : String(err);

      // Don't show error if user simply cancelled the prompt
      if (!message.includes("Permission denied") && !message.includes("AbortError")) {
        setErrorMessage(`Speaker capture: ${message}`);
      }
    }
  }, [getOrCreateMixer, rebuildRecorder, cleanupSpeaker]);

  /** Disable system/speaker audio capture */
  const disableSpeakerCapture = useCallback(() => {
    cleanupSpeaker();

    // Rebuild recorder with mic-only stream
    if (destinationRef.current && wsRef.current) {
      rebuildRecorder(destinationRef.current.stream, wsRef.current);
    }
  }, [cleanupSpeaker, rebuildRecorder]);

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
    enableSpeakerCapture,
    disableSpeakerCapture,
    isSpeakerCaptureActive,
    currentTranscript,
    finalTranscripts,
    clearTranscripts,
    status,
    errorMessage,
  };
}
