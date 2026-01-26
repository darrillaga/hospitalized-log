"use client";

// Type definitions for Web Speech API
interface SpeechRecognitionEvent {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [index: number]: {
        transcript: string;
      };
    };
  };
}

interface SpeechRecognitionErrorEvent {
  error: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface WindowWithSpeechRecognition extends Window {
  SpeechRecognition?: new () => SpeechRecognitionInstance;
  webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
}

export interface VoiceInputOptions {
  language?: string;
  continuous?: boolean;
  interimResults?: boolean;
  onResult?: (transcript: string, isFinal: boolean) => void;
  onError?: (error: string) => void;
  onStart?: () => void;
  onEnd?: () => void;
}

// Check if Web Speech API is supported
export function isVoiceInputSupported(): boolean {
  if (typeof window === "undefined") return false;
  const win = window as WindowWithSpeechRecognition;
  return "webkitSpeechRecognition" in win || "SpeechRecognition" in win;
}

// Create speech recognition instance
export function createSpeechRecognition(
  options: VoiceInputOptions = {}
): SpeechRecognitionInstance | null {
  if (!isVoiceInputSupported()) {
    return null;
  }

  const win = window as WindowWithSpeechRecognition;
  const SpeechRecognitionClass = win.webkitSpeechRecognition ?? win.SpeechRecognition;

  if (!SpeechRecognitionClass) {
    return null;
  }

  const recognition = new SpeechRecognitionClass();

  // Configure for Spanish
  recognition.lang = options.language ?? "es-ES";
  recognition.continuous = options.continuous ?? false;
  recognition.interimResults = options.interimResults ?? true;

  recognition.onresult = (event: SpeechRecognitionEvent) => {
    let transcript = "";
    let isFinal = false;

    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i];
      if (result) {
        transcript += result[0]?.transcript ?? "";
        if (result.isFinal) {
          isFinal = true;
        }
      }
    }

    options.onResult?.(transcript, isFinal);
  };

  recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
    let errorMessage = "Error de reconocimiento de voz";

    switch (event.error) {
      case "no-speech":
        errorMessage = "No se detectó voz. Intenta de nuevo.";
        break;
      case "audio-capture":
        errorMessage = "No se pudo acceder al micrófono.";
        break;
      case "not-allowed":
        errorMessage = "Permiso de micrófono denegado.";
        break;
      case "network":
        errorMessage = "Error de red. Verifica tu conexión.";
        break;
      default:
        errorMessage = `Error: ${event.error}`;
    }

    options.onError?.(errorMessage);
  };

  recognition.onstart = () => {
    options.onStart?.();
  };

  recognition.onend = () => {
    options.onEnd?.();
  };

  return recognition;
}
