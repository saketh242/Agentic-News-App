import { useCallback, useEffect, useRef, useState } from "react";
import SpeechToText from "speech-to-text";

type SpeechStatus = "idle" | "listening";

export function useSpeechRecognition(onTranscript: (text: string) => void) {
  const [status, setStatus] = useState<SpeechStatus>("idle");
  const [speechError, setSpeechError] = useState<string | null>(null);
  const [isSupported, setIsSupported] = useState(false);

  const onTranscriptRef = useRef(onTranscript);
  const listenerRef = useRef<SpeechToText | null>(null);
  const baseInputRef = useRef("");
  const listeningRef = useRef(false);

  useEffect(() => {
    onTranscriptRef.current = onTranscript;
  }, [onTranscript]);

  useEffect(() => {
    try {
      const listener = new SpeechToText(
        (finalText) => {
          const trimmed = finalText.trim();
          if (!trimmed) return;

          const combined = baseInputRef.current
            ? `${baseInputRef.current} ${trimmed}`
            : trimmed;

          baseInputRef.current = combined;
          onTranscriptRef.current(combined);
        },
        () => {
          if (listeningRef.current) {
            try {
              listenerRef.current?.startListening();
            } catch {
              listeningRef.current = false;
              setStatus("idle");
            }
          } else {
            setStatus("idle");
          }
        },
        (interimText) => {
          const trimmed = interimText.trim();
          if (!trimmed) return;

          const combined = baseInputRef.current
            ? `${baseInputRef.current} ${trimmed}`
            : trimmed;

          onTranscriptRef.current(combined);
        },
        "en-US"
      );

      listenerRef.current = listener;
      setIsSupported(true);
    } catch (err) {
      listenerRef.current = null;
      setIsSupported(false);
      setSpeechError(
        err instanceof Error
          ? err.message
          : "Speech recognition is not supported in this browser."
      );
    }

    return () => {
      listeningRef.current = false;
      listenerRef.current?.stopListening();
      listenerRef.current = null;
    };
  }, []);

  const startListening = useCallback((currentInput = "") => {
    setSpeechError(null);

    if (!listenerRef.current) {
      setSpeechError(
        isSupported
          ? "Speech listener is not ready. Refresh the page and try again."
          : "Speech recognition is not supported. Use Chrome, Edge, or Safari."
      );
      return;
    }

    baseInputRef.current = currentInput.trim();
    listeningRef.current = true;
    setStatus("listening");

    try {
      listenerRef.current.startListening();
    } catch (err) {
      listeningRef.current = false;
      setStatus("idle");
      setSpeechError(
        err instanceof Error
          ? err.message
          : "Could not start microphone. Click the mic again."
      );
    }
  }, [isSupported]);

  const stopListening = useCallback(() => {
    listeningRef.current = false;
    listenerRef.current?.stopListening();
    setStatus("idle");
  }, []);

  const clearSpeechError = useCallback(() => setSpeechError(null), []);

  return {
    status,
    isListening: status === "listening",
    isSupported,
    speechError,
    clearSpeechError,
    startListening,
    stopListening,
  };
}
