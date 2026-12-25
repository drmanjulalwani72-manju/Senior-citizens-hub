import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { TextSize } from '../types/care';

interface AccessibilityContextValue {
  easyMode: boolean;
  setEasyMode: (v: boolean) => void;
  textSize: TextSize;
  setTextSize: (v: TextSize) => void;
  highContrast: boolean;
  setHighContrast: (v: boolean) => void;
  isSpeaking: boolean;
  speakText: (text: string) => void;
  stopSpeaking: () => void;
}

const AccessibilityContext = createContext<AccessibilityContextValue | null>(null);

const STORAGE_KEY = 'scc360_a11y_v1';

export function AccessibilityProvider({ children }: { children: ReactNode }) {
  const [easyMode, setEasyModeState] = useState<boolean>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      return Boolean(saved.easyMode);
    } catch {
      return false;
    }
  });

  const [textSize, setTextSizeState] = useState<TextSize>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      return saved.textSize === 'large' || saved.textSize === 'xlarge' ? saved.textSize : 'normal';
    } catch {
      return 'normal';
    }
  });

  const [highContrast, setHighContrastState] = useState<boolean>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      return Boolean(saved.highContrast);
    } catch {
      return false;
    }
  });

  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('text-size-normal', 'text-size-large', 'text-size-xlarge');
    root.classList.add(`text-size-${textSize}`);
    root.classList.toggle('high-contrast', highContrast);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ easyMode, textSize, highContrast }));
    } catch {
      // Ignore storage errors
    }
  }, [easyMode, textSize, highContrast]);

  const speakText = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-IN';
    utterance.rate = 0.92;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  const stopSpeaking = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  return (
    <AccessibilityContext.Provider
      value={{
        easyMode,
        setEasyMode: setEasyModeState,
        textSize,
        setTextSize: setTextSizeState,
        highContrast,
        setHighContrast: setHighContrastState,
        isSpeaking,
        speakText,
        stopSpeaking,
      }}
    >
      {children}
    </AccessibilityContext.Provider>
  );
}

export function useAccessibility() {
  const ctx = useContext(AccessibilityContext);
  if (!ctx) throw new Error('useAccessibility must be used inside AccessibilityProvider');
  return ctx;
}
