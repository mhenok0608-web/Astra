import React, { useRef, useState } from 'react';
import { FileUp, Loader2, Sparkles, Trash2, X } from 'lucide-react';
import { safeFetchJson } from '../utils/safeApiClient';
import type { KhanCourse, KhanSubjectType } from '../types/khanMastery';

interface KhanCourseCreatorModalProps {
  open: boolean;
  onClose: () => void;
  onCourseCreated: (course: KhanCourse) => void;
}

const SUBJECT_OPTIONS: Array<{ value: KhanSubjectType; label: string; example: string }> = [
  { value: 'math', label: 'Mathematics', example: 'Quadratic equations & factoring, or Integration by parts' },
  { value: 'physics', label: 'Physics', example: 'Newton’s Laws & free-body diagrams' },
  { value: 'cs', label: 'Computer Science', example: 'Recursion, Big-O notation, or Binary search' },
  { value: 'languages', label: 'Languages', example: 'Spanish past tense (preterite vs imperfect)' },
  { value: 'science', label: 'Science', example: 'Cellular respiration & ATP synthesis' },
  { value: 'humanities', label: 'History & Humanities', example: 'Causes of the Industrial Revolution' },
];

export const KhanCourseCreatorModal: React.FC<KhanCourseCreatorModalProps> = ({
  open,
  onClose,
  onCourseCreated,
}) => {
  const [topic, setTopic] = useState('');
  const [subject, setSubject] = useState<KhanSubjectType>('math');
  const [levelLabel, setLevelLabel] = useState('Absolute Beginner to Proficient');
  const [pastedText, setPastedText] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const inFlightRef = useRef(false);

  if (!open) return null;

  const selectedSubject = SUBJECT_OPTIONS.find((s) => s.value === subject) ?? SUBJECT_OPTIONS[0];

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? []);
    if (picked.length === 0) return;
    setError(null);
    const merged = [...files, ...picked].slice(0, 3);
    const oversized = merged.find((f) => f.size > 10 * 1024 * 1024);
    if (oversized) {
      setError(`"${oversized.name}" exceeds the 10 MB limit per file.`);
      return;
    }
    setFiles(merged);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (inFlightRef.current) return;

    if (!topic.trim() && !pastedText.trim() && files.length === 0) {
      setError('Enter a topic, paste study notes, or upload a study file to build your course.');
      return;
    }

    inFlightRef.current = true;
    setSubmitting(true);
    setError(null);

    try {
      let result;
      if (files.length > 0) {
        const formData = new FormData();
        formData.append('topic', topic.trim());
        formData.append('subject', subject);
        formData.append('levelLabel', levelLabel.trim() || 'Beginner to Proficient');
        formData.append('pastedText', pastedText.trim());
        files.forEach((f) => formData.append('files', f));

        result = await safeFetchJson<{ course?: KhanCourse; error?: string }>(
          '/api/khan/generate-course',
          { method: 'POST', body: formData },
          { timeoutMs: 55_000, maxRetries: 1, serviceLabel: 'Course builder' }
        );
      } else {
        result = await safeFetchJson<{ course?: KhanCourse; error?: string }>(
          '/api/khan/generate-course',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              topic: topic.trim(),
              subject,
              levelLabel: levelLabel.trim() || 'Beginner to Proficient',
              pastedText: pastedText.trim(),
            }),
          },
          { timeoutMs: 55_000, maxRetries: 1, serviceLabel: 'Course builder' }
        );
      }

      if (!result.ok || !result.data?.course) {
        setError(result.error || 'Could not generate a course from this material. Please retry.');
        return;
      }

      onCourseCreated(result.data.course);
      setTopic('');
      setPastedText('');
      setFiles([]);
      onClose();
    } finally {
      inFlightRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="khan-creator-title"
    >
      <div className="world-panel w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--world-border)] pb-4">
          <div className="space-y-1">
            <div className="text-[11px] world-text-soft">
              Upload / Paste Study Material · Prerequisite-First Curriculum
            </div>
            <h2 id="khan-creator-title" className="font-serif-display text-xl font-semibold world-text">
              Create a Mastery Course
            </h2>
            <p className="text-xs world-text-muted leading-relaxed">
              Every generated course follows Course → Unit → 3 single-concept lessons → 4 mandatory stages (Learn from Zero, Worked Examples with WHY, Guided Practice with Hints, Hintless Mastery Check) plus an 8-question Unit Exam.
            </p>
          </div>
          <button
            type="button"
            onClick={() => !submitting && onClose()}
            disabled={submitting}
            className="world-btn-soft p-2 rounded-lg shrink-0 disabled:opacity-50"
            aria-label="Close course creator"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label htmlFor="khan-subject-select" className="block text-xs font-medium world-text mb-1">
                Subject Area
              </label>
              <select
                id="khan-subject-select"
                value={subject}
                disabled={submitting}
                onChange={(e) => setSubject(e.target.value as KhanSubjectType)}
                className="world-input w-full px-3 py-2 text-sm"
              >
                {SUBJECT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="khan-level-input" className="block text-xs font-medium world-text mb-1">
                Starting Level
              </label>
              <input
                id="khan-level-input"
                type="text"
                value={levelLabel}
                disabled={submitting}
                onChange={(e) => setLevelLabel(e.target.value)}
                placeholder="Absolute Beginner to Proficient"
                className="world-input w-full px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="khan-topic-input" className="block text-xs font-medium world-text mb-1">
              Course Topic or Title
            </label>
            <input
              id="khan-topic-input"
              type="text"
              value={topic}
              disabled={submitting}
              onChange={(e) => setTopic(e.target.value)}
              placeholder={`e.g., ${selectedSubject.example}`}
              className="world-input w-full px-3 py-2 text-sm"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-medium world-text">
                Upload Study Material (optional · up to 3 files, 10 MB each)
              </label>
              <button
                type="button"
                disabled={submitting || files.length >= 3}
                onClick={() => fileInputRef.current?.click()}
                className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                <FileUp className="w-3.5 h-3.5" />
                Choose Files
              </button>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.pptx,.docx,.png,.jpg,.jpeg,.webp,.txt,.md,.csv,.py,.js,.ts"
                className="hidden"
                onChange={handleFilePick}
              />
            </div>
            <p className="text-[11px] world-text-soft">
              Supports PDF, PPTX slides, DOCX notes, textbook photos (PNG/JPG/WEBP), and plain text or code files.
            </p>
            {files.length > 0 && (
              <div className="divide-y divide-[var(--world-border)] border border-[var(--world-border)] rounded-xl">
                {files.map((file, idx) => (
                  <div
                    key={`${file.name}-${idx}`}
                    className="flex items-center justify-between gap-3 px-3 py-2 text-xs"
                  >
                    <span className="truncate world-text font-medium">
                      {file.name}{' '}
                      <span className="world-text-soft font-mono font-normal">
                        · {Math.max(1, Math.round(file.size / 1024))} KB
                      </span>
                    </span>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                      className="world-text-soft hover:text-[var(--accent-primary)] p-1"
                      aria-label={`Remove ${file.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <label htmlFor="khan-pasted-input" className="block text-xs font-medium world-text mb-1">
              Or Paste Syllabus, Textbook Excerpt, or Notes (optional)
            </label>
            <textarea
              id="khan-pasted-input"
              rows={4}
              value={pastedText}
              disabled={submitting}
              onChange={(e) => setPastedText(e.target.value)}
              placeholder="Paste definitions, lecture notes, problem sets, or chapter summaries here..."
              className="world-input w-full px-3 py-2 text-sm resize-y"
            />
          </div>

          {error && (
            <div
              className="p-3 rounded-xl border text-xs leading-relaxed"
              style={{
                backgroundColor: 'var(--accent-primary-soft)',
                borderColor: 'var(--accent-primary)',
                color: 'var(--world-text)',
              }}
              role="alert"
            >
              {error}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--world-border)]">
            <span className="text-[11px] world-text-soft">
              {submitting
                ? 'Analyzing prerequisites and building 3 lessons + unit exam (15–40s)...'
                : 'Course will be saved locally in your library.'}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={submitting}
                onClick={onClose}
                className="world-btn-soft px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="world-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium whitespace-nowrap disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Building Course...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    Build Mastery Course
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
