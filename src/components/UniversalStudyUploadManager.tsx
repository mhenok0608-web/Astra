import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Download,
  FileAudio,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileVideo,
  FolderOpen,
  Loader2,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  AdaptiveCourse,
  CoreLearningPathwayId,
  RagPassageHit,
  StorageQuotaStatus,
  StudyDocumentRecord,
  StudyFileCategory,
} from '../types/adaptiveLearning';
import { ADAPTIVE_PATHWAY_META } from '../engine/adaptiveMasteryEngine';
import { useFoundation } from '../context/FoundationContext';
import {
  inferPersonalJournalCategoryFromPathway,
  PERSONAL_JOURNAL_CATEGORY_MAP,
} from '../engine/journalAndAuditEngine';

interface UploadQueueItem {
  localId: string;
  file: File;
  pathwayId: CoreLearningPathwayId;
  subjectLabel: string;
  collectionName: string;
  progressPct: number;
  status: 'uploading' | 'extracting' | 'ready' | 'error';
  errorMessage?: string;
}

export interface UniversalStudyUploadManagerProps {
  defaultPathwayId?: CoreLearningPathwayId;
  asModal?: boolean;
  onClose?: () => void;
  onCourseGenerated?: (course: AdaptiveCourse) => void;
  onDocumentsChanged?: (docs: StudyDocumentRecord[]) => void;
}

const ACCEPTED_EXTENSIONS =
  '.pdf,.txt,.md,.markdown,.docx,.pptx,.png,.jpg,.jpeg,.webp,.csv,.tsv,.mp3,.wav,.m4a,.ogg,.mp4,.mov,.webm';

const MAX_CLIENT_FILE_BYTES = 15 * 1024 * 1024;

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getCategoryIcon(category: StudyFileCategory) {
  switch (category) {
    case 'image':
      return FileImage;
    case 'csv':
      return FileSpreadsheet;
    case 'audio':
      return FileAudio;
    case 'video':
      return FileVideo;
    default:
      return FileText;
  }
}

export const UniversalStudyUploadManager: React.FC<UniversalStudyUploadManagerProps> = ({
  defaultPathwayId = 'sat_prep',
  asModal = false,
  onClose,
  onCourseGenerated,
  onDocumentsChanged,
}) => {
  const { saveJournalEntry } = useFoundation();
  const [pathwayId, setPathwayId] = useState<CoreLearningPathwayId>(defaultPathwayId);
  const [subjectLabel, setSubjectLabel] = useState<string>(
    ADAPTIVE_PATHWAY_META[defaultPathwayId]?.shortLabel ?? 'General Study'
  );
  const [collectionName, setCollectionName] = useState<string>(
    ADAPTIVE_PATHWAY_META[defaultPathwayId]?.defaultCollection ?? 'Core Study Materials'
  );

  const [documents, setDocuments] = useState<StudyDocumentRecord[]>([]);
  const [storage, setStorage] = useState<StorageQuotaStatus | null>(null);
  const [loadingDocs, setLoadingDocs] = useState<boolean>(true);
  const [filterPathway, setFilterPathway] = useState<'all' | CoreLearningPathwayId>(defaultPathwayId);
  const [filterCollection, setFilterCollection] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedDocIds, setSelectedDocIds] = useState<string[]>([]);

  const [queue, setQueue] = useState<UploadQueueItem[]>([]);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [showPasteBox, setShowPasteBox] = useState<boolean>(false);
  const [pasteTitle, setPasteTitle] = useState<string>('');
  const [pasteText, setPasteText] = useState<string>('');
  const [pasteBusy, setPasteBusy] = useState<boolean>(false);

  const [showFormatsInfo, setShowFormatsInfo] = useState<boolean>(false);
  const [ragQuery, setRagQuery] = useState<string>('');
  const [ragHits, setRagHits] = useState<RagPassageHit[]>([]);
  const [ragSearching, setRagSearching] = useState<boolean>(false);
  const [expandedDocId, setExpandedDocId] = useState<string | null>(null);

  const [courseTitleDraft, setCourseTitleDraft] = useState<string>('');
  const [generatingCourse, setGeneratingCourse] = useState<boolean>(false);
  const [banner, setBanner] = useState<{ kind: 'success' | 'error' | 'info'; message: string } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const replaceInputRef = useRef<HTMLInputElement | null>(null);
  const restoreInputRef = useRef<HTMLInputElement | null>(null);
  const [replacingDocId, setReplacingDocId] = useState<string | null>(null);

  useEffect(() => {
    setPathwayId(defaultPathwayId);
    setFilterPathway(defaultPathwayId);
    const meta = ADAPTIVE_PATHWAY_META[defaultPathwayId];
    if (meta) {
      setSubjectLabel(meta.shortLabel);
      setCollectionName(meta.defaultCollection);
    }
  }, [defaultPathwayId]);

  const fetchVault = useCallback(async () => {
    setLoadingDocs(true);
    try {
      const params = new URLSearchParams();
      if (filterPathway !== 'all') params.set('pathwayId', filterPathway);
      if (filterCollection !== 'all') params.set('collection', filterCollection);
      if (searchQuery.trim()) params.set('q', searchQuery.trim());

      const resp = await fetch(`/api/study/documents?${params.toString()}`);
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Failed to load study vault.');
      const nextDocs = (json.documents ?? []) as StudyDocumentRecord[];
      setDocuments(nextDocs);
      if (json.storage) setStorage(json.storage as StorageQuotaStatus);
      onDocumentsChanged?.(nextDocs);
    } catch (err) {
      setBanner({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Unable to reach study storage server.',
      });
    } finally {
      setLoadingDocs(false);
    }
  }, [filterPathway, filterCollection, searchQuery, onDocumentsChanged]);

  useEffect(() => {
    fetchVault();
  }, [fetchVault]);

  const uniqueCollections = useMemo(() => {
    const set = new Set<string>();
    documents.forEach((d) => {
      if (d.collectionName) set.add(d.collectionName);
    });
    return Array.from(set).sort();
  }, [documents]);

  const uploadSingleFile = useCallback(
    (item: UploadQueueItem) => {
      if (item.file.size > MAX_CLIENT_FILE_BYTES) {
        setQueue((prev) =>
          prev.map((q) =>
            q.localId === item.localId
              ? {
                  ...q,
                  status: 'error',
                  progressPct: 0,
                  errorMessage: `File is ${formatBytes(item.file.size)} — exceeds the 15 MB per-file limit.`,
                }
              : q
          )
        );
        return;
      }

      const formData = new FormData();
      formData.append('file', item.file);
      formData.append('pathwayId', item.pathwayId);
      formData.append('subjectLabel', item.subjectLabel);
      formData.append('collectionName', item.collectionName);

      const xhr = new XMLHttpRequest();
      xhr.open('POST', '/api/study/documents/upload', true);

      xhr.upload.onprogress = (ev) => {
        if (ev.lengthComputable) {
          const pct = Math.min(92, Math.round((ev.loaded / ev.total) * 92));
          setQueue((prev) =>
            prev.map((q) =>
              q.localId === item.localId
                ? {
                    ...q,
                    progressPct: pct,
                    status: pct >= 90 ? 'extracting' : 'uploading',
                    errorMessage: undefined,
                  }
                : q
            )
          );
        }
      };

      xhr.onload = () => {
        try {
          const parsed = JSON.parse(xhr.responseText || '{}');
          if (xhr.status >= 200 && xhr.status < 300 && parsed.document) {
            const uploadedDoc = parsed.document as StudyDocumentRecord;
            setQueue((prev) =>
              prev.map((q) =>
                q.localId === item.localId ? { ...q, progressPct: 100, status: 'ready' } : q
              )
            );
            setSelectedDocIds((prev) => (prev.includes(uploadedDoc.id) ? prev : [uploadedDoc.id, ...prev]));
            setBanner({
              kind: 'success',
              message: `Uploaded & indexed "${uploadedDoc.originalName}" (${uploadedDoc.extractedWordCount.toLocaleString()} words · ${uploadedDoc.chunks.length} passage chunks).`,
            });
            // Stage 5.4.4: Auto-record uploaded document in Personal Journal under matching category (status: started, 0 XP)
            const nowIso = new Date().toISOString();
            const catId = inferPersonalJournalCategoryFromPathway(uploadedDoc.pathwayId);
            const catMeta = PERSONAL_JOURNAL_CATEGORY_MAP[catId];
            void saveJournalEntry(
              {
                id: `autoj_doc_${uploadedDoc.id}`,
                section: catMeta.defaultSection,
                journalCategory: catId,
                dedupeKey: `study_doc_${uploadedDoc.id}`,
                autoRecordedSource: 'academy',
                title: `Uploaded Study Material: ${uploadedDoc.originalName}`,
                date: nowIso.slice(0, 10),
                activityTime: nowIso.slice(11, 16),
                status: 'started',
                relatedSubject: uploadedDoc.subjectLabel || catMeta.label,
                subject: uploadedDoc.subjectLabel || catMeta.label,
                topic: uploadedDoc.collectionName,
                keyLearning: `Indexed ${uploadedDoc.extractedWordCount.toLocaleString()} words across ${uploadedDoc.chunks.length} passage chunks (${uploadedDoc.processingNotes || uploadedDoc.fileCategory.toUpperCase()}).`,
                whatCompleted: `Uploaded "${uploadedDoc.originalName}" (${formatBytes(uploadedDoc.sizeBytes)}) into ${uploadedDoc.collectionName}. Marked Started (0 XP until lessons/assessments are completed).`,
                evidenceAttachments: [
                  `Study Vault Document: ${uploadedDoc.originalName} (${uploadedDoc.fileCategory.toUpperCase()}, ${formatBytes(uploadedDoc.sizeBytes)})`,
                ],
                nextActions: [
                  `Generate an adaptive Skill Tree course from "${uploadedDoc.originalName}"`,
                  `Complete Unit Practice & Quizzes to record verified mastery`,
                ],
                tags: [catMeta.shortLabel, 'Uploaded Material', uploadedDoc.fileCategory.toUpperCase()],
                isTrashed: false,
                trashedAt: null,
                createdAt: nowIso,
                updatedAt: nowIso,
                history: [],
              },
              false
            );
            fetchVault();
          } else {
            setQueue((prev) =>
              prev.map((q) =>
                q.localId === item.localId
                  ? {
                      ...q,
                      status: 'error',
                      errorMessage: parsed.error || `Upload failed (HTTP ${xhr.status}).`,
                    }
                  : q
              )
            );
          }
        } catch {
          setQueue((prev) =>
            prev.map((q) =>
              q.localId === item.localId
                ? { ...q, status: 'error', errorMessage: 'Server returned an unexpected response.' }
                : q
            )
          );
        }
      };

      xhr.onerror = () => {
        setQueue((prev) =>
          prev.map((q) =>
            q.localId === item.localId
              ? { ...q, status: 'error', errorMessage: 'Network error while uploading file. Click Retry.' }
              : q
          )
        );
      };

      xhr.send(formData);
    },
    [fetchVault, saveJournalEntry]
  );

  const enqueueFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const newItems: UploadQueueItem[] = Array.from(fileList).map((file, idx) => ({
      localId: `up_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
      file,
      pathwayId,
      subjectLabel: subjectLabel.trim() || ADAPTIVE_PATHWAY_META[pathwayId].shortLabel,
      collectionName: collectionName.trim() || ADAPTIVE_PATHWAY_META[pathwayId].defaultCollection,
      progressPct: 4,
      status: 'uploading',
    }));

    setQueue((prev) => [...newItems, ...prev].slice(0, 12));
    newItems.forEach((item) => uploadSingleFile(item));
  };

  const handleRetryQueueItem = (item: UploadQueueItem) => {
    setQueue((prev) =>
      prev.map((q) =>
        q.localId === item.localId
          ? { ...q, progressPct: 5, status: 'uploading', errorMessage: undefined }
          : q
      )
    );
    uploadSingleFile(item);
  };

  const handleUploadPastedNotes = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pasteText.trim()) return;
    setPasteBusy(true);
    setBanner(null);
    try {
      const formData = new FormData();
      formData.append('title', pasteTitle.trim() || `${subjectLabel} Study Notes`);
      formData.append('textContent', pasteText.trim());
      formData.append('pathwayId', pathwayId);
      formData.append('subjectLabel', subjectLabel.trim() || ADAPTIVE_PATHWAY_META[pathwayId].shortLabel);
      formData.append('collectionName', collectionName.trim() || ADAPTIVE_PATHWAY_META[pathwayId].defaultCollection);

      const resp = await fetch('/api/study/documents/upload', { method: 'POST', body: formData });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Failed to save study notes.');
      const doc = json.document as StudyDocumentRecord;
      setSelectedDocIds((prev) => [doc.id, ...prev]);
      setPasteTitle('');
      setPasteText('');
      setShowPasteBox(false);
      setBanner({
        kind: 'success',
        message: `Indexed pasted notes "${doc.originalName}" (${doc.extractedWordCount.toLocaleString()} words).`,
      });
      const nowIso = new Date().toISOString();
      const catId = inferPersonalJournalCategoryFromPathway(doc.pathwayId);
      const catMeta = PERSONAL_JOURNAL_CATEGORY_MAP[catId];
      void saveJournalEntry(
        {
          id: `autoj_doc_${doc.id}`,
          section: catMeta.defaultSection,
          journalCategory: catId,
          dedupeKey: `study_doc_${doc.id}`,
          autoRecordedSource: 'academy',
          title: `Uploaded Study Notes: ${doc.originalName}`,
          date: nowIso.slice(0, 10),
          activityTime: nowIso.slice(11, 16),
          status: 'started',
          relatedSubject: doc.subjectLabel || catMeta.label,
          subject: doc.subjectLabel || catMeta.label,
          topic: doc.collectionName,
          keyLearning: `Indexed ${doc.extractedWordCount.toLocaleString()} words across ${doc.chunks.length} passage chunks from pasted notes.`,
          whatCompleted: `Saved study notes "${doc.originalName}" to ${doc.collectionName} (Started · 0 XP).`,
          evidenceAttachments: [`Study Vault Notes: ${doc.originalName}`],
          nextActions: [`Generate adaptive lessons and practice drills from "${doc.originalName}"`],
          tags: [catMeta.shortLabel, 'Study Notes'],
          isTrashed: false,
          trashedAt: null,
          createdAt: nowIso,
          updatedAt: nowIso,
          history: [],
        },
        false
      );
      await fetchVault();
    } catch (err) {
      setBanner({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Unable to save study notes.',
      });
    } finally {
      setPasteBusy(false);
    }
  };

  const handleReplaceFile = async (docId: string, file: File) => {
    if (file.size > MAX_CLIENT_FILE_BYTES) {
      setBanner({ kind: 'error', message: 'Replacement file exceeds the 15 MB per-file limit.' });
      return;
    }
    setBanner({ kind: 'info', message: `Replacing document with "${file.name}"...` });
    try {
      const formData = new FormData();
      formData.append('file', file);
      const resp = await fetch(`/api/study/documents/${encodeURIComponent(docId)}/replace`, {
        method: 'PUT',
        body: formData,
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Replacement failed.');
      setBanner({
        kind: 'success',
        message: `Replaced document with "${json.document.originalName}" (${json.document.extractedWordCount} words).`,
      });
      await fetchVault();
    } catch (err) {
      setBanner({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Failed to replace document.',
      });
    } finally {
      setReplacingDocId(null);
    }
  };

  const handleDeleteDocument = async (doc: StudyDocumentRecord) => {
    try {
      const resp = await fetch(`/api/study/documents/${encodeURIComponent(doc.id)}`, {
        method: 'DELETE',
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Delete failed.');
      setSelectedDocIds((prev) => prev.filter((id) => id !== doc.id));
      setBanner({ kind: 'info', message: `Removed "${doc.originalName}" from Study Vault.` });
      await fetchVault();
    } catch (err) {
      setBanner({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Failed to delete document.',
      });
    }
  };

  const handleRagSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ragQuery.trim()) return;
    setRagSearching(true);
    try {
      const targetId = selectedDocIds.length === 1 ? selectedDocIds[0] : 'all';
      const resp = await fetch(
        `/api/study/documents/${encodeURIComponent(targetId)}/search?q=${encodeURIComponent(ragQuery.trim())}`
      );
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Passage retrieval failed.');
      setRagHits((json.hits ?? []) as RagPassageHit[]);
    } catch (err) {
      setBanner({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Search failed.',
      });
    } finally {
      setRagSearching(false);
    }
  };

  const handleGenerateCourse = async () => {
    const idsToUse = selectedDocIds.length > 0 ? selectedDocIds : documents.slice(0, 1).map((d) => d.id);
    if (idsToUse.length === 0) {
      setBanner({ kind: 'error', message: 'Upload and select at least one document first.' });
      return;
    }

    setGeneratingCourse(true);
    setBanner({
      kind: 'info',
      message: `Analyzing ${idsToUse.length} uploaded document(s) and building grounded micro-lessons, diagrams, quizzes & unit tests...`,
    });

    try {
      const meta = ADAPTIVE_PATHWAY_META[pathwayId];
      const resp = await fetch('/api/study/courses/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          documentIds: idsToUse,
          pathwayId,
          subjectDomain: subjectLabel.trim() || meta.shortLabel,
          countryOrExamTag: meta.countryOrExamTag,
          courseTitle: courseTitleDraft.trim() || undefined,
        }),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Course generation failed.');
      const course = json.course as AdaptiveCourse;
      setCourseTitleDraft('');
      setBanner({
        kind: 'success',
        message: `Generated adaptive Skill Tree "${course.title}" (${course.units.length} units) strictly grounded in your uploaded material.`,
      });
      // Stage 5.4.4: Auto-record generated adaptive course under matching Personal Journal category (status: started, 0 XP)
      const nowIso = new Date().toISOString();
      const catId = inferPersonalJournalCategoryFromPathway(course.pathwayId);
      const catMeta = PERSONAL_JOURNAL_CATEGORY_MAP[catId];
      void saveJournalEntry(
        {
          id: `autoj_course_${course.id}`,
          section: catMeta.defaultSection,
          journalCategory: catId,
          dedupeKey: `study_course_${course.id}`,
          autoRecordedSource: 'academy',
          title: `Generated Adaptive Course: ${course.title}`,
          date: nowIso.slice(0, 10),
          activityTime: nowIso.slice(11, 16),
          status: 'started',
          relatedSubject: course.subjectDomain || catMeta.label,
          subject: course.subjectDomain || catMeta.label,
          topic: `${course.units.length} adaptive units generated from uploaded study material`,
          keyLearning: course.overview || `Structured ${course.units.length}-unit course from ${course.sourceDocumentNames.join(', ')}.`,
          whatCompleted: `Generated adaptive course "${course.title}" (${course.units.length} units) grounded in: ${course.sourceDocumentNames.join(', ') || 'uploaded sources'}. Status remains Started (0 XP) until units are assessed.`,
          evidenceAttachments: course.sourceDocumentNames.map((n) => `Source Document: ${n}`),
          nextActions: [
            `Complete Unit 1 Micro-Lessons & Practice Exercises in "${course.title}"`,
            `Pass Unit Quiz to unlock verified mastery and XP`,
          ],
          tags: [catMeta.shortLabel, 'Generated Course', ...(course.countryOrExamTag ? [course.countryOrExamTag] : [])],
          isTrashed: false,
          trashedAt: null,
          createdAt: nowIso,
          updatedAt: nowIso,
          history: [],
        },
        false
      );
      onCourseGenerated?.(course);
      await fetchVault();
    } catch (err) {
      setBanner({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Failed to generate adaptive course.',
      });
    } finally {
      setGeneratingCourse(false);
    }
  };

  const handleExportBackup = async () => {
    try {
      const resp = await fetch('/api/study/backup');
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Backup export failed.');
      const blob = new Blob([JSON.stringify(json, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `cosmos-study-vault-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setBanner({ kind: 'success', message: 'Downloaded full Study Vault backup JSON.' });
    } catch (err) {
      setBanner({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Backup export failed.',
      });
    }
  };

  const handleRestoreBackup = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const resp = await fetch('/api/study/backup/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed),
      });
      const json = await resp.json();
      if (!resp.ok) throw new Error(json.error || 'Backup restore failed.');
      setBanner({
        kind: 'success',
        message: 'Restored Study Vault records from backup JSON.',
      });
      await fetchVault();
    } catch (err) {
      setBanner({
        kind: 'error',
        message: err instanceof Error ? err.message : 'Invalid backup JSON file.',
      });
    }
  };

  const content = (
    <div className="space-y-5">
      {/* Header & Storage Transparency Bar */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-300">
            Universal Study Vault · Persistent RAG Storage
          </p>
          <h3 className="font-serif-display text-lg font-semibold world-text">
            Upload Study Material &amp; Build Grounded Adaptive Courses
          </h3>
          <p className="text-xs world-text-muted mt-0.5">
            PDF (text + scanned OCR) · DOCX · PPTX · TXT / MD · Images (OCR) · CSV tables · Audio &amp; Video transcription
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportBackup}
            className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Backup JSON
          </button>
          <button
            type="button"
            onClick={() => restoreInputRef.current?.click()}
            className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restore
          </button>
          <input
            ref={restoreInputRef}
            type="file"
            accept=".json"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleRestoreBackup(f);
              e.target.value = '';
            }}
          />
          {asModal && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Upload Study Material"
              className="world-btn-soft p-1.5 rounded-lg cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Transparent Storage Quota Meter */}
      {storage && (
        <div className="world-inset p-3.5 space-y-2 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-medium world-text">
              <Database className="w-4 h-4 text-indigo-500" />
              <span className="tabular-nums">
                Storage Used: {formatBytes(storage.usedBytes)} / {formatBytes(storage.quotaBytes)} ({storage.usedPct}%)
              </span>
              <span className="world-text-soft">·</span>
              <span className="world-text-muted tabular-nums">
                Max {formatBytes(storage.maxFileSizeBytes)}/file · {storage.documentCount} doc(s) · {storage.courseCount} AI course(s)
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowFormatsInfo((v) => !v)}
              className="text-[11px] font-medium text-indigo-600 dark:text-indigo-300 hover:underline cursor-pointer"
            >
              {showFormatsInfo ? 'Hide supported formats' : 'View supported formats & OCR pipelines'}
            </button>
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className={`h-full transition-all ${
                storage.usedPct >= 85 ? 'bg-amber-500' : 'bg-indigo-500'
              }`}
              style={{ width: `${Math.min(100, Math.max(2, storage.usedPct))}%` }}
            />
          </div>
          {showFormatsInfo && (
            <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-[11px]">
              {storage.supportedFormats.map((fmt) => (
                <div
                  key={fmt.category}
                  className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] p-2"
                >
                  <div className="font-semibold world-text">{fmt.label}</div>
                  <div className="world-text-soft font-mono text-[10px] mt-0.5">
                    {fmt.extensions.join(', ')}
                  </div>
                  <div className="world-text-muted mt-1 leading-snug">{fmt.method}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {banner && (
        <div
          className={`rounded-xl border px-3.5 py-2.5 text-xs flex items-start justify-between gap-2 ${
            banner.kind === 'error'
              ? 'border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-200'
              : banner.kind === 'success'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-200'
              : 'border-indigo-500/40 bg-indigo-500/10 text-indigo-700 dark:text-indigo-200'
          }`}
        >
          <div className="flex items-start gap-2">
            {banner.kind === 'error' ? (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <span>{banner.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="opacity-70 hover:opacity-100 cursor-pointer"
            aria-label="Dismiss message"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Upload Organization Controls + Dropzone */}
      <div className="world-inset p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <div>
            <label className="block text-[11px] world-text-soft mb-1">Learning Pathway</label>
            <select
              value={pathwayId}
              onChange={(e) => {
                const next = e.target.value as CoreLearningPathwayId;
                setPathwayId(next);
                setSubjectLabel(ADAPTIVE_PATHWAY_META[next].shortLabel);
                setCollectionName(ADAPTIVE_PATHWAY_META[next].defaultCollection);
              }}
              className="world-input w-full px-2.5 py-2"
            >
              {(Object.keys(ADAPTIVE_PATHWAY_META) as CoreLearningPathwayId[]).map((pid) => (
                <option key={pid} value={pid}>
                  {ADAPTIVE_PATHWAY_META[pid].label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] world-text-soft mb-1">Subject / Topic Label</label>
            <input
              type="text"
              value={subjectLabel}
              onChange={(e) => setSubjectLabel(e.target.value)}
              placeholder="e.g., Linear Algebra, IELTS Reading"
              className="world-input w-full px-2.5 py-2"
            />
          </div>
          <div>
            <label className="block text-[11px] world-text-soft mb-1">Collection / Folder</label>
            <input
              type="text"
              value={collectionName}
              onChange={(e) => setCollectionName(e.target.value)}
              placeholder="e.g., Midterm Week 4 Slides"
              className="world-input w-full px-2.5 py-2"
            />
          </div>
        </div>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            enqueueFiles(e.dataTransfer.files);
          }}
          className={`rounded-xl border-2 border-dashed p-5 text-center transition-colors ${
            isDragging
              ? 'border-indigo-500 bg-indigo-500/10'
              : 'border-[var(--world-border-strong)] bg-[var(--world-surface)]'
          }`}
        >
          <Upload className="w-6 h-6 mx-auto text-indigo-500 mb-2" />
          <p className="text-xs font-semibold world-text">
            Drag &amp; drop multiple study files here, or browse your computer
          </p>
          <p className="text-[11px] world-text-muted mt-1">
            {ADAPTIVE_PATHWAY_META[pathwayId].acceptedExamples} · Up to 15 MB per file
          </p>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="world-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Select Study Files
            </button>
            <button
              type="button"
              onClick={() => setShowPasteBox((v) => !v)}
              className="world-btn-soft inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              {showPasteBox ? 'Hide Text Paste' : 'Or Paste Study Notes'}
            </button>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept={ACCEPTED_EXTENSIONS}
            className="sr-only"
            onChange={(e) => {
              enqueueFiles(e.target.files);
              e.target.value = '';
            }}
          />
        </div>

        {/* Optional Paste Study Text Form */}
        {showPasteBox && (
          <form onSubmit={handleUploadPastedNotes} className="space-y-2.5 pt-2 border-t border-[var(--world-border)] text-xs">
            <input
              type="text"
              value={pasteTitle}
              onChange={(e) => setPasteTitle(e.target.value)}
              placeholder="Document title (e.g., Chapter 4 Calculus Notes)"
              className="world-input w-full px-3 py-2"
            />
            <textarea
              rows={4}
              required
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder="Paste textbook excerpts, Markdown notes, formulas, or lecture transcripts..."
              className="world-input w-full p-2.5"
            />
            <button
              type="submit"
              disabled={pasteBusy}
              className="world-btn-primary inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium disabled:opacity-50 cursor-pointer"
            >
              {pasteBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
              {pasteBusy ? 'Indexing Notes...' : 'Save & Index Study Notes'}
            </button>
          </form>
        )}

        {/* Active Upload Progress Queue */}
        {queue.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-[var(--world-border)]">
            <div className="flex items-center justify-between text-[11px] world-text-soft">
              <span>Upload &amp; Extraction Activity</span>
              <button
                type="button"
                onClick={() => setQueue((prev) => prev.filter((q) => q.status !== 'ready'))}
                className="hover:underline cursor-pointer"
              >
                Clear completed
              </button>
            </div>
            {queue.map((item) => (
              <div
                key={item.localId}
                className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] p-2.5 text-xs space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="font-medium world-text truncate block">{item.file.name}</span>
                    <span className="text-[11px] world-text-soft tabular-nums">
                      {formatBytes(item.file.size)} ·{' '}
                      {item.status === 'uploading'
                        ? `Uploading ${item.progressPct}%`
                        : item.status === 'extracting'
                        ? 'Extracting text / OCR / chunking...'
                        : item.status === 'ready'
                        ? 'Indexed & ready'
                        : 'Upload failed'}
                    </span>
                  </div>
                  {item.status === 'error' && (
                    <button
                      type="button"
                      onClick={() => handleRetryQueueItem(item)}
                      className="world-btn-soft inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer shrink-0"
                    >
                      <RefreshCw className="w-3 h-3" />
                      Retry
                    </button>
                  )}
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      item.status === 'error'
                        ? 'bg-rose-500'
                        : item.status === 'ready'
                        ? 'bg-emerald-500'
                        : 'bg-indigo-500'
                    }`}
                    style={{ width: `${item.progressPct}%` }}
                  />
                </div>
                {item.errorMessage && (
                  <p className="text-[11px] text-rose-600 dark:text-rose-300">{item.errorMessage}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Document-to-Course Generation Action Bar */}
      <div className="world-panel p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex-1 min-w-0 space-y-1">
          <div className="text-xs font-semibold world-text">
            Generate Grounded Adaptive Course (Skill Tree + Diagrams + Quizzes)
          </div>
          <input
            type="text"
            value={courseTitleDraft}
            onChange={(e) => setCourseTitleDraft(e.target.value)}
            placeholder="Optional custom course title (defaults to selected file name)"
            className="world-input w-full px-3 py-1.5 text-xs"
          />
        </div>
        <button
          type="button"
          onClick={handleGenerateCourse}
          disabled={generatingCourse || documents.length === 0}
          className="world-btn-primary inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold disabled:opacity-50 whitespace-nowrap cursor-pointer"
        >
          {generatingCourse ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Sparkles className="w-4 h-4" />
          )}
          {generatingCourse
            ? 'Building Skill Tree...'
            : selectedDocIds.length > 0
            ? `Build Course from ${selectedDocIds.length} Selected`
            : 'Build Course from Latest File'}
        </button>
      </div>

      {/* Vault Library Filters + Full-Text Document List */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 world-text-soft" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter stored documents by name, heading, or text..."
              className="world-input w-full pl-8 pr-3 py-2"
            />
          </div>
          <select
            value={filterPathway}
            onChange={(e) => setFilterPathway(e.target.value as 'all' | CoreLearningPathwayId)}
            className="world-input px-2.5 py-2"
          >
            <option value="all">All Pathways</option>
            {(Object.keys(ADAPTIVE_PATHWAY_META) as CoreLearningPathwayId[]).map((pid) => (
              <option key={pid} value={pid}>
                {ADAPTIVE_PATHWAY_META[pid].shortLabel}
              </option>
            ))}
          </select>
          <select
            value={filterCollection}
            onChange={(e) => setFilterCollection(e.target.value)}
            className="world-input px-2.5 py-2"
          >
            <option value="all">All Collections</option>
            {uniqueCollections.map((col) => (
              <option key={col} value={col}>
                {col}
              </option>
            ))}
          </select>
        </div>

        <input
          ref={replaceInputRef}
          type="file"
          accept={ACCEPTED_EXTENSIONS}
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f && replacingDocId) handleReplaceFile(replacingDocId, f);
            e.target.value = '';
          }}
        />

        {loadingDocs ? (
          <div className="world-inset p-6 text-center text-xs world-text-muted flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            Loading Study Vault...
          </div>
        ) : documents.length === 0 ? (
          <div className="world-inset p-6 text-center space-y-1">
            <FolderOpen className="w-6 h-6 mx-auto world-text-soft" />
            <p className="text-xs font-medium world-text">No uploaded study files in this filter yet.</p>
            <p className="text-[11px] world-text-muted">
              Upload PDFs, DOCX, PPTX, Markdown, CSV tables, scanned images, or audio/video lectures above to create grounded courses.
            </p>
          </div>
        ) : (
          <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
            {documents.map((doc) => {
              const Icon = getCategoryIcon(doc.fileCategory);
              const isSelected = selectedDocIds.includes(doc.id);
              const isExpanded = expandedDocId === doc.id;
              return (
                <div
                  key={doc.id}
                  className={`rounded-xl border p-3 text-xs transition-colors ${
                    isSelected
                      ? 'border-indigo-500/60 bg-indigo-500/5'
                      : 'border-[var(--world-border)] bg-[var(--world-surface)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <label className="flex items-start gap-2.5 min-w-0 cursor-pointer flex-1">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() =>
                          setSelectedDocIds((prev) =>
                            prev.includes(doc.id) ? prev.filter((id) => id !== doc.id) : [...prev, doc.id]
                          )
                        }
                        className="mt-0.5 rounded border-slate-400"
                      />
                      <Icon className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <div className="font-semibold world-text truncate">{doc.originalName}</div>
                        <div className="text-[11px] world-text-muted mt-0.5 tabular-nums">
                          {ADAPTIVE_PATHWAY_META[doc.pathwayId]?.shortLabel ?? doc.pathwayId} · {doc.collectionName} ·{' '}
                          {formatBytes(doc.sizeBytes)} · {doc.extractedWordCount.toLocaleString()} words ·{' '}
                          {doc.chunks.length} chunk(s)
                        </div>
                        <div className="text-[11px] world-text-soft mt-0.5">{doc.processingNotes}</div>
                      </div>
                    </label>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setExpandedDocId(isExpanded ? null : doc.id)}
                        className="world-btn-soft px-2 py-1 rounded-lg text-[11px] cursor-pointer"
                      >
                        {isExpanded ? 'Hide' : 'Inspect'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setReplacingDocId(doc.id);
                          replaceInputRef.current?.click();
                        }}
                        className="world-btn-soft px-2 py-1 rounded-lg text-[11px] cursor-pointer"
                        title="Replace file"
                      >
                        Replace
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteDocument(doc)}
                        className="world-btn-soft p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                        aria-label={`Delete ${doc.originalName}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="mt-2.5 pt-2.5 border-t border-[var(--world-border)] space-y-2 text-[11px]">
                      {doc.extractedHeadings.length > 0 && (
                        <div>
                          <span className="font-semibold world-text">Detected Sections: </span>
                          <span className="world-text-muted">{doc.extractedHeadings.slice(0, 6).join(' · ')}</span>
                        </div>
                      )}
                      {doc.chunks[0] && (
                        <div className="rounded-lg bg-[var(--world-surface-soft)] p-2.5 world-text-muted leading-relaxed">
                          <span className="font-semibold world-text">{doc.chunks[0].pageOrSlide}: </span>
                          {doc.chunks[0].text.slice(0, 320)}
                          {doc.chunks[0].text.length > 320 ? '…' : ''}
                        </div>
                      )}
                      {doc.parsedTables && doc.parsedTables.length > 0 && (
                        <div className="world-text-soft">
                          Structured table ready for Split-Screen Practice ({doc.parsedTables[0].headers.length} columns ×{' '}
                          {doc.parsedTables[0].rows.length} rows).
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* RAG Passage Retrieval Search Bar */}
      {documents.length > 0 && (
        <div className="world-inset p-3.5 space-y-2.5 text-xs">
          <form onSubmit={handleRagSearch} className="flex items-center gap-2">
            <input
              type="text"
              value={ragQuery}
              onChange={(e) => setRagQuery(e.target.value)}
              placeholder="Search exact passages across your uploaded files (RAG retrieval)..."
              className="world-input flex-1 px-3 py-2"
            />
            <button
              type="submit"
              disabled={ragSearching}
              className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-2 rounded-lg font-medium cursor-pointer"
            >
              {ragSearching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
              Retrieve Passages
            </button>
          </form>
          {ragHits.length > 0 && (
            <div className="space-y-1.5 max-h-44 overflow-y-auto">
              {ragHits.map((hit) => (
                <div
                  key={`${hit.documentId}_${hit.chunkId}`}
                  className="rounded-lg border border-[var(--world-border)] bg-[var(--world-surface)] p-2.5 text-[11px]"
                >
                  <div className="font-semibold world-text">
                    {hit.documentName} · {hit.pageOrSlide} · {hit.heading}
                  </div>
                  <p className="world-text-muted mt-0.5 leading-relaxed">{hit.excerpt}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );

  if (!asModal) {
    return <section className="world-panel p-5">{content}</section>;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Universal Study Material Upload Manager"
    >
      <div className="world-panel w-full max-w-4xl max-h-[90vh] overflow-y-auto p-6 shadow-2xl">
        {content}
      </div>
    </div>
  );
};
