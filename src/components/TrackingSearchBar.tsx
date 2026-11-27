import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mic, MicOff, ArrowRight, Search, AlertCircle } from 'lucide-react';

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResult {
  readonly isFinal: boolean;
  readonly length: number;
  [index: number]: SpeechRecognitionAlternative;
}

interface SpeechRecognitionResultList {
  readonly length: number;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionEvent extends Event {
  readonly resultIndex: number;
  readonly results: SpeechRecognitionResultList;
}

interface SpeechRecognitionErrorEvent extends Event {
  readonly error: string;
  readonly message: string;
}

interface SpeechRecognitionInstance extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: ((this: SpeechRecognitionInstance, ev: Event) => void) | null;
  onresult: ((this: SpeechRecognitionInstance, ev: SpeechRecognitionEvent) => void) | null;
  onerror: ((this: SpeechRecognitionInstance, ev: SpeechRecognitionErrorEvent) => void) | null;
  onend: ((this: SpeechRecognitionInstance, ev: Event) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

interface TrackingSearchBarProps {
  initialValue?: string;
  placeholder?: string;
  compact?: boolean;
}

function normalizeSpokenTrackingNumber(transcript: string): string {
  return transcript
    .replace(/\b(dash|hyphen|minus)\b/gi, '-')
    .replace(/\s+/g, '')
    .replace(/[^A-Za-z0-9-]/g, '')
    .toUpperCase();
}

export default function TrackingSearchBar({
  initialValue = '',
  placeholder = 'Enter or speak tracking number (e.g. LF-B8C2D4E1)',
  compact = false,
}: TrackingSearchBarProps) {
  const navigate = useNavigate();
  const [inputValue, setInputValue] = useState(initialValue);
  const [isListening, setIsListening] = useState(false);
  const [voiceFeedback, setVoiceFeedback] = useState<string | null>(null);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const SpeechRecognitionCtor =
    typeof window !== 'undefined'
      ? ((window as unknown as {
          SpeechRecognition?: new () => SpeechRecognitionInstance;
          webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
        }).SpeechRecognition ||
        (window as unknown as {
          webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
        }).webkitSpeechRecognition)
      : undefined;

  const isSpeechSupported = Boolean(SpeechRecognitionCtor);

  useEffect(() => {
    setInputValue(initialValue);
  }, [initialValue]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore cleanup errors
        }
        recognitionRef.current = null;
      }
    };
  }, []);

  const handleStopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors
      }
    }
    setIsListening(false);
  };

  const handleToggleVoice = () => {
    setVoiceError(null);

    if (!SpeechRecognitionCtor) {
      setVoiceError('Voice input is not supported in this browser. Try Chrome, Edge, or Safari.');
      return;
    }

    if (isListening) {
      handleStopListening();
      return;
    }

    try {
      const recognition = new SpeechRecognitionCtor();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = 'en-US';
      recognitionRef.current = recognition;

      recognition.onstart = () => {
        setIsListening(true);
        setVoiceError(null);
        setVoiceFeedback('Listening... Say your tracking number clearly.');
      };

      recognition.onresult = (event: SpeechRecognitionEvent) => {
        let combined = '';
        let hasFinal = false;

        for (let i = 0; i < event.results.length; i++) {
          const result = event.results[i];
          if (result && result[0]) {
            combined += result[0].transcript;
            if (result.isFinal) hasFinal = true;
          }
        }

        const formatted = normalizeSpokenTrackingNumber(combined);
        if (formatted) {
          setInputValue(formatted);
          setVoiceFeedback(
            hasFinal
              ? `Captured "${formatted}" — tap Track to view parcel status.`
              : `Hearing: ${formatted}...`
          );
        }
      };

      recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
        setIsListening(false);
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setVoiceError('Microphone permission denied. Please allow microphone access to use voice input.');
        } else if (event.error === 'no-speech') {
          setVoiceError('No speech detected. Tap the microphone and try speaking again.');
        } else if (event.error === 'audio-capture') {
          setVoiceError('No microphone found on this device.');
        } else if (event.error !== 'aborted') {
          setVoiceError('Could not capture voice input. Please try again or type the number.');
        }
        setVoiceFeedback(null);
      };

      recognition.onend = () => {
        setIsListening(false);
        recognitionRef.current = null;
      };

      recognition.start();
    } catch {
      setIsListening(false);
      setVoiceError('Unable to start voice recognition.');
      setVoiceFeedback(null);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = inputValue.trim().toUpperCase();
    if (!cleaned) return;
    if (isListening) handleStopListening();
    setVoiceError(null);
    setVoiceFeedback(null);
    navigate(`/track/${encodeURIComponent(cleaned)}`);
  };

  return (
    <div className="w-full space-y-2.5">
      <form
        onSubmit={handleSubmit}
        className={`flex items-center gap-1.5 sm:gap-2 bg-white border border-[#D5E0E2] focus-within:border-[#F26D0E] focus-within:ring-4 focus-within:ring-[#F26D0E]/10 rounded-full shadow-sm transition-all ${
          compact ? 'p-1.5' : 'p-1.5 sm:p-2'
        }`}
      >
        <Search className="h-4 w-4 sm:h-5 sm:w-5 text-[#5A6B6E] ml-3 sm:ml-4 shrink-0 hidden sm:block" />
        <input
          type="text"
          value={inputValue}
          onChange={(e) => {
            setInputValue(e.target.value);
            if (voiceError) setVoiceError(null);
          }}
          placeholder={placeholder}
          aria-label="Tracking number"
          className="min-w-0 flex-1 bg-transparent px-3 sm:px-3 py-2.5 sm:py-3 text-sm sm:text-base font-medium text-[#1F292B] placeholder:text-[#5A6B6E] focus:outline-none"
        />

        <button
          type="button"
          onClick={handleToggleVoice}
          disabled={!isSpeechSupported && !isListening}
          aria-label={isListening ? 'Stop voice input' : 'Speak tracking number'}
          aria-pressed={isListening}
          title={
            !isSpeechSupported
              ? 'Voice input is not supported in this browser'
              : isListening
                ? 'Stop listening'
                : 'Speak tracking number'
          }
          className={`shrink-0 min-w-[44px] min-h-[44px] px-3 sm:px-3.5 rounded-full flex items-center justify-center gap-1.5 text-xs font-bold transition-all active:scale-95 ${
            isListening
              ? 'bg-[#F26D0E] text-white animate-pulse shadow-md'
              : isSpeechSupported
                ? 'bg-[#EEF4F5] hover:bg-[#0B3033] text-[#1F292B] hover:text-white'
                : 'bg-[#EEF4F5] text-[#5A6B6E]/50 cursor-not-allowed'
          }`}
        >
          {isListening ? <MicOff className="h-4 w-4 sm:h-5 sm:w-5" /> : <Mic className="h-4 w-4 sm:h-5 sm:w-5" />}
          <span className="hidden sm:inline">{isListening ? 'Listening' : 'Voice'}</span>
        </button>

        <button
          type="submit"
          aria-label="Track parcel"
          className="shrink-0 min-w-[44px] min-h-[44px] px-4 sm:px-6 bg-[#0B3033] hover:bg-[#F26D0E] text-white rounded-full font-semibold text-sm flex items-center justify-center gap-1.5 transition-all active:scale-95"
        >
          <span className="hidden sm:inline">Track</span>
          <ArrowRight className="h-4 w-4 sm:h-5 sm:w-5" />
        </button>
      </form>

      {voiceFeedback && !voiceError && (
        <p
          role="status"
          className="text-xs sm:text-[13px] font-medium text-[#0B3033] px-3 flex items-center gap-2"
        >
          <span className={`inline-block h-2 w-2 rounded-full shrink-0 ${isListening ? 'bg-[#F26D0E] animate-ping' : 'bg-[#34c759]'}`} />
          <span>{voiceFeedback}</span>
        </p>
      )}

      {voiceError && (
        <p
          role="alert"
          className="text-xs sm:text-[13px] font-medium text-[#ff3b30] px-3 flex items-center gap-1.5"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{voiceError}</span>
        </p>
      )}

      {!isSpeechSupported && !voiceError && (
        <p className="text-[11px] font-medium text-[#5A6B6E] px-3">
          Voice input requires a browser with Speech Recognition support (Chrome, Edge, or Safari).
        </p>
      )}
    </div>
  );
}
