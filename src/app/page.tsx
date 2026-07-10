"use client";

import { useState, useRef, useEffect } from "react";
import {
  Video,
  Mic,
  MicOff,
  Brain,
  Activity,
  AlertTriangle,
  Trash2,
  ChevronDown,
  Volume2,
  VolumeX,
} from "lucide-react";
import { useAudioCopilot } from "@/hooks/useAudioCopilot";
import { getActivePatient, patients, type PatientProfile } from "@/lib/mockData";

/* ─────────────────────── Main Page ─────────────────────── */

export default function Home() {
  const [selectedPatient, setSelectedPatient] = useState<PatientProfile>(
    getActivePatient(),
  );
  const [showPatientPicker, setShowPatientPicker] = useState(false);

  const {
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
  } = useAudioCopilot();

  const isListening = status === "connected";
  const isConnecting = status === "connecting";

  const handleToggleSession = async () => {
    if (isListening) {
      stopListening();
    } else {
      await startListening();
    }
  };

  return (
    <div className="flex h-screen flex-col overflow-hidden" style={{ background: "var(--background)" }}>
      {/* ─── Top Bar ─── */}
      <header
        className="flex items-center justify-between px-6 py-3 border-b"
        style={{ borderColor: "var(--border-subtle)", background: "var(--surface)" }}
      >
        <div className="flex items-center gap-3">
          <div
            className="flex items-center justify-center w-9 h-9 rounded-lg"
            style={{ background: "var(--accent-soft)" }}
          >
            <Brain className="w-5 h-5" style={{ color: "var(--accent)" }} />
          </div>
          <div>
            <h1 className="text-base font-semibold tracking-tight" style={{ color: "var(--text-primary)" }}>
              Theris
            </h1>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              Voice-Native Therapist Copilot
            </p>
          </div>
        </div>

        {/* Patient selector */}
        <div className="relative">
          <button
            id="patient-selector"
            onClick={() => setShowPatientPicker((p) => !p)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm transition-colors cursor-pointer"
            style={{
              background: "var(--surface-raised)",
              border: "1px solid var(--border)",
              color: "var(--text-secondary)",
            }}
          >
            <span className="w-2 h-2 rounded-full" style={{ background: "var(--success)" }} />
            {selectedPatient.name}
            <ChevronDown className="w-3.5 h-3.5" />
          </button>

          {showPatientPicker && (
            <div
              className="absolute right-0 top-full mt-1 w-56 rounded-lg shadow-xl z-50 overflow-hidden animate-fade-in-up"
              style={{ background: "var(--surface-raised)", border: "1px solid var(--border)" }}
            >
              {patients.map((p) => (
                <button
                  key={p.id}
                  onClick={() => {
                    setSelectedPatient(p);
                    setShowPatientPicker(false);
                  }}
                  className="w-full text-left px-4 py-2.5 text-sm transition-colors cursor-pointer flex items-center gap-2"
                  style={{
                    color: p.id === selectedPatient.id ? "var(--accent)" : "var(--text-secondary)",
                    background: p.id === selectedPatient.id ? "var(--accent-soft)" : "transparent",
                  }}
                  onMouseEnter={(e) => {
                    if (p.id !== selectedPatient.id) {
                      (e.target as HTMLElement).style.background = "var(--surface-overlay)";
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (p.id !== selectedPatient.id) {
                      (e.target as HTMLElement).style.background = "transparent";
                    }
                  }}
                >
                  <span
                    className="w-2 h-2 rounded-full flex-shrink-0"
                    style={{
                      background: p.id === selectedPatient.id ? "var(--accent)" : "var(--text-muted)",
                    }}
                  />
                  {p.name}, {p.age}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Connection status */}
        <div className="flex items-center gap-2">
          <StatusBadge status={status} />
        </div>
      </header>

      {/* ─── Main Content ─── */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left: Session Area */}
        <main className="flex flex-1 flex-col overflow-hidden" style={{ borderRight: "1px solid var(--border-subtle)" }}>
          {/* Video placeholder */}
          <div className="relative flex-shrink-0 mx-4 mt-4 rounded-xl overflow-hidden" style={{ height: "45%" }}>
            <div
              className="absolute inset-0 flex flex-col items-center justify-center"
              style={{ background: "var(--surface)" }}
            >
              <div
                className="flex items-center justify-center w-16 h-16 rounded-2xl mb-3"
                style={{ background: "var(--surface-overlay)" }}
              >
                <Video className="w-7 h-7" style={{ color: "var(--text-muted)" }} />
              </div>
              <p className="text-sm font-medium" style={{ color: "var(--text-muted)" }}>
                Telehealth Video Feed
              </p>
              <p className="text-xs mt-1" style={{ color: "var(--text-muted)", opacity: 0.6 }}>
                Camera feed will appear here during session
              </p>
            </div>

            {/* Live indicator when connected */}
            {isListening && (
              <div
                className="absolute top-3 right-3 flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium animate-fade-in-up"
                style={{ background: "rgba(239,68,68,0.2)", color: "#f87171" }}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                LIVE
              </div>
            )}
          </div>

          {/* Transcript area */}
          <div className="flex-1 flex flex-col overflow-hidden mx-4 mt-3 mb-3">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4" style={{ color: "var(--accent)" }} />
                <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
                  Live Transcript
                </span>
              </div>
              {finalTranscripts.length > 0 && (
                <button
                  id="clear-transcripts"
                  onClick={() => {
                    clearTranscripts();
                  }}
                  className="flex items-center gap-1 px-2 py-1 rounded text-xs transition-opacity cursor-pointer"
                  style={{ color: "var(--text-muted)", opacity: 0.7 }}
                  onMouseEnter={(e) => {
                    (e.target as HTMLElement).style.opacity = "1";
                  }}
                  onMouseLeave={(e) => {
                    (e.target as HTMLElement).style.opacity = "0.7";
                  }}
                >
                  <Trash2 className="w-3 h-3" />
                  Clear
                </button>
              )}
            </div>

            <TranscriptView
              finalTranscripts={finalTranscripts}
              currentTranscript={currentTranscript}
              isListening={isListening}
            />
          </div>

          {/* Control bar */}
          <ControlBar
            isListening={isListening}
            isConnecting={isConnecting}
            errorMessage={errorMessage}
            onToggle={handleToggleSession}
            transcriptCount={finalTranscripts.length}
            isSpeakerCaptureActive={isSpeakerCaptureActive}
            onToggleSpeaker={isSpeakerCaptureActive ? disableSpeakerCapture : enableSpeakerCapture}
          />
        </main>

        {/* Right: Patient Info Sidebar */}
        <PatientSidebar
          isListening={isListening}
          patient={selectedPatient}
        />
      </div>
    </div>
  );
}

/* ─────────────────────── Status Badge ─────────────────────── */

function StatusBadge({ status }: { status: string }) {
  const config: Record<string, { color: string; bg: string; label: string }> = {
    idle: { color: "var(--text-muted)", bg: "var(--surface-overlay)", label: "Ready" },
    connecting: { color: "var(--warning)", bg: "var(--warning-soft)", label: "Connecting…" },
    connected: { color: "var(--success)", bg: "var(--success-soft)", label: "Listening" },
    error: { color: "var(--danger)", bg: "var(--danger-soft)", label: "Error" },
    closed: { color: "var(--text-muted)", bg: "var(--surface-overlay)", label: "Disconnected" },
  };

  const c = config[status] ?? config.idle;

  return (
    <span
      className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium"
      style={{ color: c.color, background: c.bg }}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${status === "connected" ? "animate-pulse" : ""}`}
        style={{ background: c.color }}
      />
      {c.label}
    </span>
  );
}

/* ─────────────────────── Transcript View ─────────────────────── */

function TranscriptView({
  finalTranscripts,
  currentTranscript,
  isListening,
}: {
  finalTranscripts: string[];
  currentTranscript: string;
  isListening: boolean;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [finalTranscripts, currentTranscript]);

  const isEmpty = finalTranscripts.length === 0 && !currentTranscript;

  return (
    <div
      ref={scrollRef}
      className="flex-1 overflow-y-auto rounded-xl p-4"
      style={{ background: "var(--surface)", border: "1px solid var(--border-subtle)" }}
    >
      {isEmpty ? (
        <div className="flex flex-col items-center justify-center h-full opacity-40">
          <Mic className="w-8 h-8 mb-2" style={{ color: "var(--text-muted)" }} />
          <p className="text-sm" style={{ color: "var(--text-muted)" }}>
            {isListening ? "Listening for speech…" : "Start a session to see the transcript"}
          </p>
        </div>
      ) : (
        <div className="space-y-1">
          {finalTranscripts.map((text, idx) => (
            <p key={idx} className="text-sm leading-relaxed" style={{ color: "var(--text-primary)" }}>
              {text}
            </p>
          ))}
          {currentTranscript && (
            <p className="text-sm leading-relaxed italic" style={{ color: "var(--accent)", opacity: 0.7 }}>
              {currentTranscript}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/* ─────────────────────── Control Bar ─────────────────────── */

function ControlBar({
  isListening,
  isConnecting,
  errorMessage,
  onToggle,
  transcriptCount,
  isSpeakerCaptureActive,
  onToggleSpeaker,
}: {
  isListening: boolean;
  isConnecting: boolean;
  errorMessage: string | null;
  onToggle: () => void;
  transcriptCount: number;
  isSpeakerCaptureActive: boolean;
  onToggleSpeaker: () => void;
}) {
  return (
    <div
      className="flex items-center justify-between px-4 py-3 border-t"
      style={{ borderColor: "var(--border-subtle)", background: "var(--surface)" }}
    >
      <div className="flex items-center gap-3">
        {/* Session toggle */}
        <button
          id="session-toggle"
          onClick={onToggle}
          disabled={isConnecting}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
            isConnecting ? "opacity-60 cursor-wait" : ""
          }`}
          style={{
            background: isListening
              ? "var(--danger-soft)"
              : "linear-gradient(135deg, var(--accent), #818cf8)",
            color: isListening ? "var(--danger)" : "#fff",
            border: isListening ? "1px solid rgba(239,68,68,0.3)" : "none",
            boxShadow: isListening ? "none" : "0 4px 14px rgba(99,102,241,0.3)",
          }}
        >
          {isListening ? (
            <>
              <MicOff className="w-4 h-4" /> End Session
            </>
          ) : isConnecting ? (
            <>
              <Mic className="w-4 h-4 animate-pulse" /> Connecting…
            </>
          ) : (
            <>
              <Mic className="w-4 h-4" /> Start Session
            </>
          )}
        </button>

        {/* Speaker capture toggle */}
        {isListening && (
          <button
            id="speaker-toggle"
            onClick={onToggleSpeaker}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-all cursor-pointer animate-fade-in-up"
            style={{
              background: isSpeakerCaptureActive ? "var(--success-soft)" : "var(--surface-raised)",
              color: isSpeakerCaptureActive ? "var(--success)" : "var(--text-secondary)",
              border: isSpeakerCaptureActive ? "1px solid rgba(34,197,94,0.3)" : "1px solid var(--border)",
            }}
            title={isSpeakerCaptureActive ? "Disable speaker audio capture" : "Capture speaker/earphone audio (patient voice)"}
          >
            {isSpeakerCaptureActive ? (
              <><Volume2 className="w-3.5 h-3.5" /> Speaker On</>
            ) : (
              <><VolumeX className="w-3.5 h-3.5" /> Speaker Off</>
            )}
          </button>
        )}
      </div>

      {/* Error message */}
      {errorMessage && (
        <div className="flex items-center gap-1.5 text-xs" style={{ color: "var(--danger)" }}>
          <AlertTriangle className="w-3.5 h-3.5" />
          {errorMessage}
        </div>
      )}

      {/* Transcript count */}
      <span className="text-xs tabular-nums" style={{ color: "var(--text-muted)" }}>
        {transcriptCount} segment{transcriptCount !== 1 ? "s" : ""} transcribed
      </span>
    </div>
  );
}

/* ─────────────────────── Patient Sidebar ─────────────────────── */

function PatientSidebar({
  isListening,
  patient,
}: {
  isListening: boolean;
  patient: PatientProfile;
}) {
  return (
    <aside
      className="flex flex-col w-[380px] flex-shrink-0 overflow-hidden"
      style={{ background: "var(--surface)" }}
    >
      {/* Sidebar header */}
      <div
        className="flex items-center justify-between px-5 py-3 border-b"
        style={{ borderColor: "var(--border-subtle)" }}
      >
        <div className="flex items-center gap-2">
          <div className="relative">
            <Brain className="w-4 h-4" style={{ color: "var(--accent)" }} />
            {isListening && (
              <span
                className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full animate-pulse-ring"
                style={{ background: "var(--success)" }}
              />
            )}
          </div>
          <span className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
            Patient Info
          </span>
        </div>
      </div>

      {/* Patient summary card */}
      <div className="px-4 pt-4 pb-2">
        <div className="glass-card-raised p-3">
          <div className="flex items-center gap-2 mb-2">
            <span className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold" style={{ background: "var(--accent-soft)", color: "var(--accent)" }}>
              {patient.name.split(" ").map((n) => n[0]).join("")}
            </span>
            <div>
              <p className="text-sm font-medium" style={{ color: "var(--text-primary)" }}>{patient.name}</p>
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>Age {patient.age}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-1">
            {patient.presentingConcerns.map((c, i) => (
              <span
                key={i}
                className="px-2 py-0.5 rounded-full text-[10px] font-medium"
                style={{ background: "var(--surface-overlay)", color: "var(--text-secondary)" }}
              >
                {c}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Recent session notes */}
      <div className="flex-1 overflow-y-auto px-4 pb-4 mt-2">
        <p className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: "var(--text-muted)" }}>
          Recent Session Notes
        </p>
        <div className="space-y-3">
          {patient.recentSessionNotes.map((note, idx) => (
            <div
              key={idx}
              className="glass-card-raised p-3 animate-fade-in-up"
              style={{ animationDelay: `${idx * 60}ms` }}
            >
              <p className="text-xs leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                {note}
              </p>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}

