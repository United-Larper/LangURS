"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { LANGUAGE_OPTIONS, type Section, type TargetLanguage } from "@/lib/rewriter-types";

export interface ActiveWordPointer {
  sectionIndex: number;
  chunkIndex: number;
  wordIndex: number;
}

interface ChunkQueueItem {
  sectionIndex: number;
  chunkIndex: number;
  text: string;
  words: string[];
}

export interface UseTtsReturn {
  isSupported: boolean;
  isPlaying: boolean;
  isPaused: boolean;
  rate: number;
  setRate: (rate: number) => void;
  voices: SpeechSynthesisVoice[];
  selectedVoiceUri: string;
  setSelectedVoiceUri: (uri: string) => void;
  activeWord: ActiveWordPointer | null;
  playAll: () => void;
  playFromChunk: (sectionIndex: number, chunkIndex: number) => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
}

function buildQueue(sections: Section[]): ChunkQueueItem[] {
  const queue: ChunkQueueItem[] = [];
  for (const section of sections) {
    section.chunks.forEach((chunkText, chunkIndex) => {
      const cleaned = chunkText.trim();
      if (!cleaned) return;
      const words = cleaned.split(/\s+/).filter(Boolean);
      queue.push({
        sectionIndex: section.index,
        chunkIndex,
        text: cleaned,
        words,
      });
    });
  }
  return queue;
}

function findWordIndexAtCharOffset(text: string, charIndex: number): number {
  const prefix = text.slice(0, Math.max(0, charIndex)).trimStart();
  if (!prefix) return 0;
  const matches = prefix.match(/\S+/g);
  return matches ? Math.max(0, matches.length - 1) : 0;
}

export function useTts(sections: Section[], language: TargetLanguage): UseTtsReturn {
  const [isSupported, setIsSupported] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [rate, setRateState] = useState(1);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceUri, setSelectedVoiceUri] = useState("");
  const [activeWord, setActiveWord] = useState<ActiveWordPointer | null>(null);

  const queue = useMemo(() => buildQueue(sections), [sections]);
  const queueRef = useRef<ChunkQueueItem[]>(queue);
  queueRef.current = queue;

  const rateRef = useRef(rate);
  rateRef.current = rate;

  const selectedVoiceUriRef = useRef(selectedVoiceUri);
  selectedVoiceUriRef.current = selectedVoiceUri;

  const currentIdxRef = useRef<number>(0);
  const sessionTokenRef = useRef<number>(0);
  const fallbackTimerRef = useRef<number | null>(null);
  const sawBoundaryRef = useRef<boolean>(false);

  const clearFallbackTimer = useCallback(() => {
    if (fallbackTimerRef.current !== null) {
      window.clearInterval(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
  }, []);

  const stop = useCallback(() => {
    sessionTokenRef.current += 1;
    clearFallbackTimer();
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsPlaying(false);
    setIsPaused(false);
    setActiveWord(null);
  }, [clearFallbackTimer]);

  // Initialize browser speech voices cleanly on mount and language change.
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setIsSupported(false);
      return;
    }
    setIsSupported(true);

    const langCode = LANGUAGE_OPTIONS.find((l) => l.id === language)?.speechLang ?? "en-US";
    const langPrefix = langCode.split("-")[0] ?? "en";

    const loadVoices = () => {
      const available = window.speechSynthesis.getVoices();
      setVoices(available);
      if (available.length > 0) {
        const preferred =
          available.find((v) => v.lang.toLowerCase() === langCode.toLowerCase()) ??
          available.find((v) => v.lang.toLowerCase().startsWith(langPrefix)) ??
          available[0];
        if (preferred) {
          setSelectedVoiceUri((prev) =>
            available.some(
              (v) => v.voiceURI === prev && v.lang.toLowerCase().startsWith(langPrefix),
            )
              ? prev
              : preferred.voiceURI,
          );
        }
      }
    };

    loadVoices();
    window.speechSynthesis.addEventListener("voiceschanged", loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", loadVoices);
    };
  }, [language]);

  // Cancel active speech when sections change or component unmounts.
  useEffect(() => {
    return () => {
      stop();
    };
  }, [sections, stop]);

  const speakQueueAt = useCallback(
    (index: number, token: number) => {
      if (token !== sessionTokenRef.current) return;
      const items = queueRef.current;
      const item = items[index];
      if (!item) {
        clearFallbackTimer();
        setIsPlaying(false);
        setIsPaused(false);
        setActiveWord(null);
        return;
      }

      currentIdxRef.current = index;
      sawBoundaryRef.current = false;
      clearFallbackTimer();

      const utterance = new SpeechSynthesisUtterance(item.text);
      utterance.rate = rateRef.current;
      const langCode = LANGUAGE_OPTIONS.find((l) => l.id === language)?.speechLang ?? "en-US";
      utterance.lang = langCode;

      const availableVoices = window.speechSynthesis.getVoices();
      const matchedVoice = availableVoices.find((v) => v.voiceURI === selectedVoiceUriRef.current);
      if (matchedVoice) {
        utterance.voice = matchedVoice;
      }

      setActiveWord({
        sectionIndex: item.sectionIndex,
        chunkIndex: item.chunkIndex,
        wordIndex: 0,
      });

      let estimatedWordIndex = 0;
      const approxMsPerWord = Math.max(160, Math.round(350 / Math.max(0.5, rateRef.current)));
      fallbackTimerRef.current = window.setInterval(() => {
        if (token !== sessionTokenRef.current || sawBoundaryRef.current) {
          return;
        }
        if (window.speechSynthesis.paused) return;
        estimatedWordIndex = Math.min(item.words.length - 1, estimatedWordIndex + 1);
        setActiveWord({
          sectionIndex: item.sectionIndex,
          chunkIndex: item.chunkIndex,
          wordIndex: estimatedWordIndex,
        });
      }, approxMsPerWord);

      utterance.onboundary = (event) => {
        if (token !== sessionTokenRef.current) return;
        if (event.name && event.name !== "word") return;
        sawBoundaryRef.current = true;
        const wordIndex = findWordIndexAtCharOffset(item.text, event.charIndex);
        setActiveWord({
          sectionIndex: item.sectionIndex,
          chunkIndex: item.chunkIndex,
          wordIndex: Math.min(wordIndex, Math.max(0, item.words.length - 1)),
        });
      };

      utterance.onend = () => {
        if (token !== sessionTokenRef.current) return;
        clearFallbackTimer();
        speakQueueAt(index + 1, token);
      };

      utterance.onerror = () => {
        if (token !== sessionTokenRef.current) return;
        clearFallbackTimer();
        setIsPlaying(false);
        setIsPaused(false);
        setActiveWord(null);
      };

      window.speechSynthesis.speak(utterance);
    },
    [clearFallbackTimer, language],
  );

  const playFromQueueIndex = useCallback(
    (startIndex: number) => {
      if (!isSupported || queueRef.current.length === 0) return;
      sessionTokenRef.current += 1;
      const token = sessionTokenRef.current;
      clearFallbackTimer();
      window.speechSynthesis.cancel();
      setIsPlaying(true);
      setIsPaused(false);
      speakQueueAt(startIndex, token);
    },
    [clearFallbackTimer, isSupported, speakQueueAt],
  );

  const playAll = useCallback(() => {
    playFromQueueIndex(0);
  }, [playFromQueueIndex]);

  const playFromChunk = useCallback(
    (sectionIndex: number, chunkIndex: number) => {
      const idx = queueRef.current.findIndex(
        (item) => item.sectionIndex === sectionIndex && item.chunkIndex === chunkIndex,
      );
      playFromQueueIndex(idx >= 0 ? idx : 0);
    },
    [playFromQueueIndex],
  );

  const pause = useCallback(() => {
    if (!isSupported || !isPlaying) return;
    window.speechSynthesis.pause();
    setIsPaused(true);
  }, [isPlaying, isSupported]);

  const resume = useCallback(() => {
    if (!isSupported || !isPlaying) return;
    window.speechSynthesis.resume();
    setIsPaused(false);
  }, [isPlaying, isSupported]);

  const setRate = useCallback(
    (nextRate: number) => {
      setRateState(nextRate);
      rateRef.current = nextRate;
      if (isPlaying && !isPaused) {
        playFromQueueIndex(currentIdxRef.current);
      }
    },
    [isPaused, isPlaying, playFromQueueIndex],
  );

  return {
    isSupported,
    isPlaying,
    isPaused,
    rate,
    setRate,
    voices,
    selectedVoiceUri,
    setSelectedVoiceUri,
    activeWord,
    playAll,
    playFromChunk,
    pause,
    resume,
    stop,
  };
}
