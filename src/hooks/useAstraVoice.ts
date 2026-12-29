import { useCallback, useEffect, useRef, useState } from 'react';
import { safeFetchJson } from '../utils/safeApiClient';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
  isFinal: boolean;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function useAstraVoice() {
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const speechInputSupported = getSpeechRecognitionCtor() !== null;

  const stopSpeaking = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
      audioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore already stopped
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
  }, []);

  const startListening = useCallback(
    (onTranscript: (text: string) => void) => {
      const Ctor = getSpeechRecognitionCtor();
      if (!Ctor) {
        setVoiceStatus('Browser microphone dictation is unavailable here; type your question instead.');
        return;
      }

      stopSpeaking();
      stopListening();
      setVoiceStatus(null);

      try {
        const recognition = new Ctor();
        recognition.lang = 'en-US';
        recognition.interimResults = false;
        recognition.continuous = false;

        recognition.onresult = (event) => {
          let combined = '';
          for (let i = 0; i < event.results.length; i += 1) {
            combined += event.results[i][0]?.transcript ?? '';
          }
          const trimmed = combined.trim();
          if (trimmed) {
            onTranscript(trimmed);
          }
        };

        recognition.onerror = (ev) => {
          setVoiceStatus(`Microphone note: ${ev.error}`);
          setIsListening(false);
        };

        recognition.onend = () => {
          setIsListening(false);
          recognitionRef.current = null;
        };

        recognitionRef.current = recognition;
        setIsListening(true);
        recognition.start();
      } catch {
        setIsListening(false);
        setVoiceStatus('Could not start voice dictation.');
      }
    },
    [stopListening, stopSpeaking]
  );

  const speakText = useCallback(
    async (text: string) => {
      const cleaned = text.trim();
      if (!cleaned) return;
      stopSpeaking();
      setVoiceStatus(null);
      setIsSpeaking(true);

      try {
        const result = await safeFetchJson<{ audioBase64?: string; mimeType?: string }>(
          '/api/astra/tts',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: cleaned.slice(0, 1000) }),
          },
          { timeoutMs: 22_000, maxRetries: 0, serviceLabel: 'Astra voice' }
        );

        if (result.ok && result.data?.audioBase64) {
          const audio = new Audio(
            `data:${result.data.mimeType || 'audio/wav'};base64,${result.data.audioBase64}`
          );
          audioRef.current = audio;
          audio.onended = () => {
            setIsSpeaking(false);
            audioRef.current = null;
          };
          audio.onerror = () => {
            setIsSpeaking(false);
            audioRef.current = null;
          };
          await audio.play();
          return;
        }
      } catch {
        // Fallback to browser SpeechSynthesis below
      }

      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        const utter = new SpeechSynthesisUtterance(cleaned.slice(0, 900));
        utter.rate = 1.0;
        utter.onend = () => setIsSpeaking(false);
        utter.onerror = () => setIsSpeaking(false);
        window.speechSynthesis.speak(utter);
      } else {
        setIsSpeaking(false);
        setVoiceStatus('Voice playback is not supported in this browser.');
      }
    },
    [stopSpeaking]
  );

  useEffect(() => {
    return () => {
      stopListening();
      stopSpeaking();
    };
  }, [stopListening, stopSpeaking]);

  return {
    speechInputSupported,
    isListening,
    isSpeaking,
    voiceStatus,
    startListening,
    stopListening,
    speakText,
    stopSpeaking,
  };
}
