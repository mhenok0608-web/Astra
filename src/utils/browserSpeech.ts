export function canUseBrowserSpeech(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function stopBrowserSpeech(): void {
  if (!canUseBrowserSpeech()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore speech synthesis errors on unsupported browsers
  }
}

export function speakText(
  text: string,
  lang: string,
  rate: number = 1.0,
  onEnd?: () => void
): boolean {
  if (!canUseBrowserSpeech() || !text.trim()) return false;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = rate;
    utterance.onend = () => onEnd?.();
    utterance.onerror = () => onEnd?.();
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    onEnd?.();
    return false;
  }
}
