import { useEffect, useRef, useState } from "react";

// Minimal typing for the Web Speech API (Chrome/Edge expose it as webkitSpeechRecognition).
interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: { transcript: string };
}
interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}
interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognition(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: SpeechRecognitionCtor; webkitSpeechRecognition?: SpeechRecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export interface VoiceNote {
  audioUrl: string | null;
  transcript: string;
  durationSec: number;
  /** False when the browser cannot transcribe (e.g. Firefox/Safari without Web Speech). */
  transcriptionSupported: boolean;
  /** Last Web Speech error code (network, not-allowed, no-speech, audio-capture…), if any. */
  recognitionError: string | null;
}

const MAX_SECONDS = 30;
const RECOGNITION_GRACE_MS = 2500;

export function useVoiceNote(onDone: (note: VoiceNote) => void, onError: (message: string) => void) {
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const transcriptRef = useRef("");
  const interimRef = useRef("");
  const recognitionErrorRef = useRef<string | null>(null);
  const startedAtRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const stoppingRef = useRef(false);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  const cleanup = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  };

  useEffect(() => () => {
    recognitionRef.current?.abort();
    if (recorderRef.current?.state === "recording") recorderRef.current.stop();
    cleanup();
  }, []);

  const start = async () => {
    if (recording) return;
    const Recognition = getSpeechRecognition();
    const canRecord =
      typeof window !== "undefined" && window.isSecureContext && Boolean(navigator.mediaDevices?.getUserMedia) && typeof MediaRecorder !== "undefined";
    if (!canRecord && !Recognition) {
      onError("Tu navegador no permite grabar audio aquí. Usa Chrome o Edge desde localhost.");
      return;
    }
    chunksRef.current = [];
    transcriptRef.current = "";
    interimRef.current = "";
    recognitionErrorRef.current = null;
    stoppingRef.current = false;

    if (canRecord) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;
        const recorder = new MediaRecorder(stream);
        recorder.ondataavailable = (event) => { if (event.data.size > 0) chunksRef.current.push(event.data); };
        recorder.start();
        recorderRef.current = recorder;
      } catch (err) {
        const name = err instanceof DOMException ? err.name : "";
        onError(name === "NotAllowedError" ? "Permite el acceso al micrófono para enviar audios." : "No pudimos abrir el micrófono.");
        cleanup();
        return;
      }
    }

    if (Recognition) {
      const recognition = new Recognition();
      recognition.lang = "es-PE";
      recognition.continuous = true;
      // Interim results are kept as a fallback: if the user stops before Chrome
      // finalizes the phrase, we still have what was heard.
      recognition.interimResults = true;
      recognition.onresult = (event) => {
        let interim = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          if (!result) continue;
          if (result.isFinal) transcriptRef.current = `${transcriptRef.current} ${result[0].transcript}`.trim();
          else interim += result[0].transcript;
        }
        interimRef.current = interim.trim();
      };
      recognition.onerror = (event) => {
        if (event.error !== "aborted") recognitionErrorRef.current = event.error;
      };
      // Chrome ends recognition on its own after a pause; restart while still recording.
      recognition.onend = () => {
        if (stoppingRef.current || recognitionRef.current !== recognition) return;
        const fatal = ["not-allowed", "service-not-allowed", "network", "audio-capture"];
        if (recognitionErrorRef.current && fatal.includes(recognitionErrorRef.current)) return;
        try { recognition.start(); } catch { /* already running */ }
      };
      try {
        recognition.start();
        recognitionRef.current = recognition;
      } catch {
        recognitionRef.current = null;
      }
    }

    startedAtRef.current = Date.now();
    setElapsed(0);
    setRecording(true);
    timerRef.current = setInterval(() => {
      const seconds = Math.floor((Date.now() - startedAtRef.current) / 1000);
      setElapsed(seconds);
      if (seconds >= MAX_SECONDS) void stop();
    }, 250);
  };

  const stop = async (discard = false) => {
    if (stoppingRef.current) return;
    stoppingRef.current = true;
    const durationSec = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    setRecording(false);

    const recorder = recorderRef.current;
    recorderRef.current = null;
    const audioDone = new Promise<string | null>((resolve) => {
      if (!recorder || recorder.state === "inactive") return resolve(null);
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        resolve(blob.size > 0 ? URL.createObjectURL(blob) : null);
      };
      recorder.stop();
    });

    const recognition = recognitionRef.current;
    recognitionRef.current = null;
    const transcriptDone = new Promise<void>((resolve) => {
      if (!recognition) return resolve();
      const timeout = setTimeout(resolve, RECOGNITION_GRACE_MS);
      recognition.onend = () => { clearTimeout(timeout); resolve(); };
      recognition.stop();
    });

    const [audioUrl] = await Promise.all([audioDone, transcriptDone]);
    cleanup();
    if (discard) {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      return;
    }
    const transcript = `${transcriptRef.current} ${interimRef.current}`.trim();
    onDoneRef.current({
      audioUrl,
      transcript,
      durationSec,
      transcriptionSupported: Boolean(recognition),
      recognitionError: transcript ? null : recognitionErrorRef.current,
    });
  };

  return { recording, elapsed, start, stop: () => stop(false), cancel: () => stop(true) };
}
