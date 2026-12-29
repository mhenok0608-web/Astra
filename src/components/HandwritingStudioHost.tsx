import React, { useEffect, useState } from 'react';
import type { OpenHandwritingStudioDetail } from '../types/handwriting';
import { HandwritingScriptStudio } from './HandwritingScriptStudio';

/**
 * Global overlay host mounted inside LayoutShell above the AI Avatar drawer (z-[60]).
 * Opening the Handwriting & Script Studio from any lesson, floating button, or AI Avatar chat
 * never resets lesson state, scroll position, or chat history.
 */
export const HandwritingStudioHost: React.FC = () => {
  const [openDetail, setOpenDetail] = useState<OpenHandwritingStudioDetail | null>(null);

  useEffect(() => {
    const onOpen = (e: Event) => {
      const ce = e as CustomEvent<OpenHandwritingStudioDetail>;
      if (!ce.detail) return;
      setOpenDetail({
        language: ce.detail.language === 'german' ? 'german' : 'chinese',
        mode: ce.detail.mode ?? 'basics',
        targetId: ce.detail.targetId,
        sourceLabel: ce.detail.sourceLabel,
      });
    };
    window.addEventListener('handwriting-studio:open', onOpen);
    return () => window.removeEventListener('handwriting-studio:open', onOpen);
  }, []);

  useEffect(() => {
    if (!openDetail) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenDetail(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [openDetail]);

  if (!openDetail) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-5 backdrop-blur-sm"
      style={{ backgroundColor: 'color-mix(in srgb, var(--world-bg) 78%, transparent)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Handwriting and Script Studio"
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpenDetail(null);
      }}
    >
      <HandwritingScriptStudio
        initialLanguage={openDetail.language}
        initialMode={openDetail.mode}
        initialTargetId={openDetail.targetId}
        sourceLabel={openDetail.sourceLabel}
        isModal
        onClose={() => setOpenDetail(null)}
      />
    </div>
  );
};
