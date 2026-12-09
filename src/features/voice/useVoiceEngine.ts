import { useCallback, useEffect, useRef, useState } from 'react';
import { useSystemStore } from '@/store/useSystemStore';

interface SpeechRecognitionInstance extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
}

interface SpeechRecognitionEventLike {
  results: {
    length: number;
    [index: number]: {
      isFinal: boolean;
      [index: number]: { transcript: string };
    };
  };
}

type SpeechCtor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechCtor | null {
  const win = window as unknown as {
    SpeechRecognition?: SpeechCtor;
    webkitSpeechRecognition?: SpeechCtor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function useVoiceEngine(onFinalTranscript?: (text: string) => void) {
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const setOrbState = useSystemStore((s) => s.setOrbState);
  const ttsEnabled = useSystemStore((s) => s.ttsEnabled);

  const sttSupported = typeof window !== 'undefined' && Boolean(getSpeechRecognitionCtor());
  const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      if (ttsSupported) window.speechSynthesis.cancel();
    };
  }, [ttsSupported]);

  const startListening = useCallback(() => {
    setVoiceError(null);
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setVoiceError('Speech recognition is not supported in this browser. Use text input instead.');
      return;
    }

    try {
      const recognition = new Ctor();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      let latestFinal = '';

      recognition.onresult = (event) => {
        let interim = '';
        for (let i = 0; i < event.results.length; i++) {
          const piece = event.results[i][0]?.transcript || '';
          if (event.results[i].isFinal) {
            latestFinal += piece + ' ';
          } else {
            interim += piece;
          }
        }
        setTranscript((latestFinal + interim).trim());
      };

      recognition.onerror = (event) => {
        if (event.error === 'not-allowed') {
          setVoiceError('Microphone permission denied. Please enable microphone access.');
        } else if (event.error === 'network') {
          setVoiceError('Network interruption during speech recognition.');
        } else if (event.error !== 'aborted') {
          setVoiceError(`Voice input error: ${event.error}`);
        }
        setIsListening(false);
        setOrbState('idle');
      };

      recognition.onend = () => {
        setIsListening(false);
        setOrbState('idle');
        const cleaned = latestFinal.trim();
        if (cleaned && onFinalTranscript) {
          onFinalTranscript(cleaned);
        }
      };

      recognitionRef.current = recognition;
      setTranscript('');
      setIsListening(true);
      setOrbState('listening');
      recognition.start();
    } catch {
      setVoiceError('Unable to start microphone.');
      setIsListening(false);
      setOrbState('idle');
    }
  }, [onFinalTranscript, setOrbState]);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    setIsListening(false);
    setOrbState('idle');
  }, [setOrbState]);

  const speak = useCallback(
    (text: string, force = false) => {
      if (!ttsSupported || (!ttsEnabled && !force) || !text.trim()) return;
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.02;
      utterance.pitch = 0.95;
      utterance.onstart = () => {
        setIsSpeaking(true);
        setOrbState('responding');
      };
      utterance.onend = () => {
        setIsSpeaking(false);
        setOrbState('idle');
      };
      utterance.onerror = () => {
        setIsSpeaking(false);
        setOrbState('idle');
      };
      window.speechSynthesis.speak(utterance);
    },
    [setOrbState, ttsEnabled, ttsSupported]
  );

  const stopSpeaking = useCallback(() => {
    if (ttsSupported) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setOrbState('idle');
  }, [setOrbState, ttsSupported]);

  return {
    sttSupported,
    ttsSupported,
    isListening,
    isSpeaking,
    transcript,
    voiceError,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
  };
}
