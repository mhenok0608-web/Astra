import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  Download,
  FileCheck2,
  FileUp,
  History,
  Pause,
  PenLine,
  Play,
  Plus,
  RotateCcw,
  Search,
  Shuffle,
  Sparkles,
  Square,
  Trash2,
  Upload,
} from 'lucide-react';
import { useFoundation } from '../context/FoundationContext';
import {
  EVIDENCE_STATUS_LABELS,
  EVIDENCE_STATUS_ORDER,
  EssayAssessmentRecord,
  EssayCategory,
  EssayEntry,
  EssayWeaknessFinding,
  EvidenceStatus,
  FinalReadFlag,
  FinalReadSession,
} from '../types/foundation';
import { createId } from '../db/indexedDb';
import { WRITING_PROMPTS } from '../data/referenceCatalog';
import {
  buildBlackNotebookPayloadFromEssayIssue,
  buildJournalEntryFromEssayAssessment,
  buildJournalEntryFromFinalRead,
  buildRecordsFromAiResponse,
  runLocalEssayAnalysis,
  splitIntoParagraphs,
} from '../engine/essayReviewEngine';
import { EmptySanctuary, EnvironmentHero } from './DesignSystem';
import { EssayStudioMentorCard } from './PersistentAvatarGuide';
import { UniversalStudyUploadManager } from './UniversalStudyUploadManager';
import { EssayDeepAnalysisPanel } from './essay/EssayDeepAnalysisPanel';
import { EssayFinalReadPanel } from './essay/EssayFinalReadPanel';
import { EssayVisualAnalyticsPanel } from './essay/EssayVisualAnalyticsPanel';

const ESSAY_CATEGORIES: EssayCategory[] = [
  'Personal Statement',
  'Supplemental',
  'Scholarship Essay',
  'Statement of Purpose',
  'Academic & Research Document',
  'Application Document',
  'Academic Essay',
  'SAT / IELTS / DET Writing',
  'Research Paper',
  'Reflection',
  'Creative',
];

function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

export function EssayStudioView() {
  const {
    data,
    createOrUpdateEssay,
    saveEssayRevision,
    logEssayTimedSession,
    trashEssay,
    restoreEssay,
    permanentlyDeleteEssay,
    saveJournalEntry,
    navigationIntent,
    clearNavigationIntent,
    navigateTo,
    requestConfirm,
    notify,
  } = useFoundation();

  const [linkedUniEssay, setLinkedUniEssay] = useState<{
    universityId?: string;
    universityName?: string;
    contextLabel?: string;
  } | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [deskTab, setDeskTab] = useState<'write' | 'deep_analysis' | 'final_read' | 'analytics'>(
    'write'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | EssayCategory>('all');
  const [viewTrash, setViewTrash] = useState(false);

  const [title, setTitle] = useState('');
  const [topic, setTopic] = useState('');
  const [category, setCategory] = useState<EssayCategory>('Personal Statement');
  const [targetUniversityId, setTargetUniversityId] = useState('');
  const [wordLimitInput, setWordLimitInput] = useState('');
  const [status, setStatus] = useState<EvidenceStatus>('started');
  const [content, setContent] = useState('');
  const [resourcesText, setResourcesText] = useState('');
  const [keyLearning, setKeyLearning] = useState('');
  const [nextActionsText, setNextActionsText] = useState('');
  const [revisionSummary, setRevisionSummary] = useState('');
  const [saveStateLabel, setSaveStateLabel] = useState<string>('Idle');
  const [showHistoryPanel, setShowHistoryPanel] = useState(false);
  const [showStudyUploadModal, setShowStudyUploadModal] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState(false);
  const [analyzingMode, setAnalyzingMode] = useState<null | 'ai' | 'local'>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const docUploadInputRef = useRef<HTMLInputElement | null>(null);
  const editorTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  const [promptObj, setPromptObj] = useState<{ promptText: string; suggestedMinutes: number } | null>(
    null
  );
  const [timerTargetMins, setTimerTargetMins] = useState(25);
  const [timerRemainingSec, setTimerRemainingSec] = useState(25 * 60);
  const [timerElapsedSec, setTimerElapsedSec] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const startWordCountRef = useRef<number>(0);

  const selectedEssay = useMemo(
    () => data.essays.find((e) => e.id === selectedId) ?? null,
    [data.essays, selectedId]
  );

  useEffect(() => {
    if (!selectedEssay) return;
    setTitle(selectedEssay.title);
    setTopic(selectedEssay.topic);
    setCategory(selectedEssay.category);
    setTargetUniversityId(selectedEssay.targetUniversityId ?? '');
    setWordLimitInput(selectedEssay.wordLimit ? String(selectedEssay.wordLimit) : '');
    setStatus(selectedEssay.status);
    setContent(selectedEssay.content);
    setResourcesText(selectedEssay.resourcesUsed.join('\n'));
    setKeyLearning(selectedEssay.keyLearning);
    setNextActionsText(selectedEssay.nextActions.join('\n'));
    setPromptObj(selectedEssay.promptUsed ?? null);
    setAnalysisError(null);
    setSaveStateLabel(`Synced (${selectedEssay.updatedAt.slice(0, 19).replace('T', ' ')})`);
  }, [selectedEssay?.id]);

  const autosaveTimeoutRef = useRef<number | null>(null);
  const triggerAutosave = (
    overrides?: Partial<{
      title: string;
      topic: string;
      category: EssayCategory;
      targetUniversityId: string;
      wordLimitInput: string;
      status: EvidenceStatus;
      content: string;
      resourcesText: string;
      keyLearning: string;
      nextActionsText: string;
      promptUsed: { promptText: string; suggestedMinutes: number } | undefined;
    }>,
    historyNote?: string
  ) => {
    if (!selectedEssay || selectedEssay.isTrashed) return;
    setSaveStateLabel('Saving...');
    if (autosaveTimeoutRef.current) window.clearTimeout(autosaveTimeoutRef.current);

    autosaveTimeoutRef.current = window.setTimeout(async () => {
      const resolvedUniId = overrides?.targetUniversityId ?? targetUniversityId;
      const resolvedUni = data.universities.find((u) => u.id === resolvedUniId);
      const rawLimit = (overrides?.wordLimitInput ?? wordLimitInput).trim();
      const parsedLimit = rawLimit ? Number(rawLimit) : null;
      const validWordLimit =
        parsedLimit && Number.isFinite(parsedLimit) && parsedLimit > 0
          ? Math.round(parsedLimit)
          : null;

      const nextEssay: EssayEntry = {
        ...selectedEssay,
        title: (overrides?.title ?? title).trim() || 'Untitled Writing Entry',
        topic: overrides?.topic ?? topic,
        category: overrides?.category ?? category,
        targetUniversityId: resolvedUni?.id || undefined,
        targetUniversityName: resolvedUni?.name || undefined,
        wordLimit: validWordLimit,
        status: overrides?.status ?? status,
        content: overrides?.content ?? content,
        resourcesUsed: (overrides?.resourcesText ?? resourcesText)
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        keyLearning: overrides?.keyLearning ?? keyLearning,
        nextActions: (overrides?.nextActionsText ?? nextActionsText)
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        promptUsed:
          overrides?.promptUsed !== undefined ? overrides.promptUsed : promptObj ?? undefined,
      };
      const saved = await createOrUpdateEssay(nextEssay, historyNote);
      setSaveStateLabel(`Auto-saved to IndexedDB (${saved.updatedAt.slice(11, 19)})`);
    }, 450);
  };

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerElapsedSec((e) => e + 1);
      setTimerRemainingSec((r) => {
        if (r <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return r - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  useEffect(() => {
    if (!timerRunning && timerRemainingSec === 0 && timerElapsedSec > 0 && selectedEssay) {
      const mins = Math.max(1, Math.round(timerElapsedSec / 60));
      const delta = countWords(content) - startWordCountRef.current;
      logEssayTimedSession(selectedEssay.id, mins, delta, true).then(() => {
        setTimerElapsedSec(0);
        setTimerRemainingSec(timerTargetMins * 60);
      });
    }
  }, [
    timerRunning,
    timerRemainingSec,
    timerElapsedSec,
    selectedEssay,
    content,
    timerTargetMins,
    logEssayTimedSession,
  ]);

  const handleCreateNewEssay = async (withRandomPrompt: boolean = false) => {
    const now = new Date().toISOString();
    const chosenPrompt = withRandomPrompt
      ? WRITING_PROMPTS[Math.floor(Math.random() * WRITING_PROMPTS.length)]
      : null;

    const newEntry: EssayEntry = {
      id: createId('essay'),
      title: chosenPrompt ? `Prompt Draft: ${chosenPrompt.category}` : 'Untitled Essay Draft',
      topic: chosenPrompt ? chosenPrompt.promptText : '',
      category: (chosenPrompt?.category as EssayCategory) || 'Personal Statement',
      content: '',
      resourcesUsed: [],
      keyLearning: '',
      nextActions: [],
      promptUsed: chosenPrompt
        ? { promptText: chosenPrompt.promptText, suggestedMinutes: chosenPrompt.suggestedMinutes }
        : undefined,
      status: 'started',
      revisions: [],
      timedSessions: [],
      isTrashed: false,
      trashedAt: null,
      createdAt: now,
      updatedAt: now,
      history: [],
    };
    const saved = await createOrUpdateEssay(newEntry);
    setViewTrash(false);
    setSelectedId(saved.id);
    if (chosenPrompt) {
      setTimerTargetMins(chosenPrompt.suggestedMinutes);
      setTimerRemainingSec(chosenPrompt.suggestedMinutes * 60);
      setTimerElapsedSec(0);
    }
  };

  useEffect(() => {
    if (
      navigationIntent?.essayAction === 'new' ||
      navigationIntent?.essayAction === 'prompt' ||
      navigationIntent?.essayUniversityContext ||
      navigationIntent?.fromUniversityId
    ) {
      const withPrompt = navigationIntent.essayAction === 'prompt';
      const hasAction =
        navigationIntent.essayAction === 'new' || navigationIntent.essayAction === 'prompt';
      if (navigationIntent.essayUniversityContext || navigationIntent.fromUniversityId) {
        setLinkedUniEssay({
          universityId: navigationIntent.fromUniversityId,
          universityName: navigationIntent.fromUniversityName,
          contextLabel: navigationIntent.essayUniversityContext,
        });
      }
      clearNavigationIntent();
      if (hasAction) {
        void handleCreateNewEssay(withPrompt);
      }
    }
  }, [navigationIntent, clearNavigationIntent]);

  const handleSaveRevision = async () => {
    if (!selectedEssay) return;
    const resolvedUni = data.universities.find((u) => u.id === targetUniversityId);
    const parsedLimit = wordLimitInput.trim() ? Number(wordLimitInput.trim()) : null;
    await createOrUpdateEssay({
      ...selectedEssay,
      title: title.trim() || 'Untitled Writing Entry',
      topic,
      category,
      targetUniversityId: resolvedUni?.id || undefined,
      targetUniversityName: resolvedUni?.name || undefined,
      wordLimit:
        parsedLimit && Number.isFinite(parsedLimit) && parsedLimit > 0
          ? Math.round(parsedLimit)
          : null,
      status,
      content,
      resourcesUsed: resourcesText.split('\n').map((s) => s.trim()).filter(Boolean),
      keyLearning,
      nextActions: nextActionsText.split('\n').map((s) => s.trim()).filter(Boolean),
    });
    await saveEssayRevision(
      selectedEssay.id,
      revisionSummary.trim() || `Revision (${countWords(content)} words)`
    );
    setRevisionSummary('');
  };

  const handleUploadEssayDocument = async (file: File) => {
    setUploadingDoc(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const resp = await fetch('/api/essay/upload-document', {
        method: 'POST',
        body: formData,
      });
      const json = (await resp.json()) as {
        fileName?: string;
        extractedText?: string;
        wordCount?: number;
        error?: string;
      };
      if (!resp.ok || !json.extractedText) {
        notify({
          kind: 'error',
          title: 'Could not import document',
          detail: json.error || 'Upload a readable .pdf, .docx, .txt, or .md file.',
        });
        return;
      }

      const now = new Date().toISOString();
      const cleanBaseTitle = (json.fileName || file.name)
        .replace(/\.[^.]+$/, '')
        .replace(/[_-]+/g, ' ')
        .trim();

      const initialRevId = createId('rev');
      const newEntry: EssayEntry = {
        id: createId('essay'),
        title: cleanBaseTitle || 'Uploaded Document Draft',
        topic: '',
        category: categoryFilter === 'all' ? 'Personal Statement' : categoryFilter,
        targetUniversityId: linkedUniEssay?.universityId,
        targetUniversityName: linkedUniEssay?.universityName,
        uploadedFileName: json.fileName || file.name,
        content: json.extractedText,
        resourcesUsed: [`Imported file: ${json.fileName || file.name}`],
        keyLearning: '',
        nextActions: [],
        status: 'started',
        revisions: [
          {
            id: initialRevId,
            timestamp: now,
            wordCount: countWords(json.extractedText),
            summary: `Original uploaded document (${json.fileName || file.name})`,
            contentSnapshot: json.extractedText,
          },
        ],
        timedSessions: [],
        assessments: [],
        isTrashed: false,
        trashedAt: null,
        createdAt: now,
        updatedAt: now,
        history: [],
      };
      const saved = await createOrUpdateEssay(
        newEntry,
        `Imported "${json.fileName || file.name}" (${countWords(json.extractedText)} words) into Essay Studio.`
      );
      setViewTrash(false);
      setSelectedId(saved.id);
      setDeskTab('write');
      notify({
        kind: 'success',
        title: 'Document imported into Essay Studio',
        detail: `"${saved.title}" (${countWords(json.extractedText)} words) saved with baseline version history.`,
      });
    } catch {
      notify({
        kind: 'error',
        title: 'Upload failed',
        detail: 'Network error while extracting document text.',
      });
    } finally {
      setUploadingDoc(false);
    }
  };

  const handleRunAnalysis = async (
    engineMode: 'ai' | 'local',
    purpose: 'deep_analysis' | 'final_read'
  ) => {
    if (!selectedEssay) return;
    const trimmed = content.trim();
    if (trimmed.length < 40) {
      setAnalysisError(
        'Write or upload at least 40 characters in your draft before running Deep Analysis or Final Read.'
      );
      return;
    }

    setAnalysisError(null);
    setAnalyzingMode(engineMode);

    try {
      const resolvedUni = data.universities.find((u) => u.id === targetUniversityId);
      const parsedLimit = wordLimitInput.trim() ? Number(wordLimitInput.trim()) : null;
      const validLimit =
        parsedLimit && Number.isFinite(parsedLimit) && parsedLimit > 0
          ? Math.round(parsedLimit)
          : null;

      // Sync latest draft first so IndexedDB always reflects what is analyzed
      const syncedEssay: EssayEntry = {
        ...selectedEssay,
        title: title.trim() || 'Untitled Writing Entry',
        topic,
        category,
        targetUniversityId: resolvedUni?.id || undefined,
        targetUniversityName: resolvedUni?.name || undefined,
        wordLimit: validLimit,
        status,
        content,
        resourcesUsed: resourcesText.split('\n').map((s) => s.trim()).filter(Boolean),
        keyLearning,
        nextActions: nextActionsText.split('\n').map((s) => s.trim()).filter(Boolean),
      };

      // When running a Final Read recheck (or first Final Read), preserve the current version in revisions
      const existingSession = selectedEssay.finalReadSession;
      const isRecheck = purpose === 'final_read' && Boolean(existingSession);
      if (isRecheck) {
        await createOrUpdateEssay(syncedEssay);
        await saveEssayRevision(
          selectedEssay.id,
          `Final Read Recheck #${(existingSession?.recheckCount ?? 0) + 1} (${countWords(content)} words)`
        );
      }

      const existingCount = (selectedEssay.assessments ?? []).length;
      const versionLabel = isRecheck
        ? `Final Read Recheck #${(existingSession?.recheckCount ?? 0) + 1}`
        : purpose === 'final_read'
        ? `Final Read Pass #1`
        : `Draft Analysis #${existingCount + 1}`;

      let built: { assessment: EssayAssessmentRecord; finalReadSession: FinalReadSession };

      if (engineMode === 'ai') {
        const resp = await fetch('/api/essay/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: syncedEssay.title,
            category: syncedEssay.category,
            prompt: syncedEssay.promptUsed?.promptText || syncedEssay.topic,
            targetUniversity: syncedEssay.targetUniversityName,
            wordLimit: syncedEssay.wordLimit,
            content,
            mode: purpose,
          }),
        });
        const payload = (await resp.json()) as {
          scoringMethodId?: 'essay_rubric_v1_ai';
          scoringMethodLabel?: string;
          analysis?: Record<string, unknown>;
          error?: string;
        };
        if (!resp.ok || !payload.analysis) {
          setAnalysisError(
            payload.error ||
              'AI Deep Review could not complete right now. You can retry or run Local Structural Check.'
          );
          return;
        }
        built = buildRecordsFromAiResponse({
          essay: syncedEssay,
          content,
          scoringMethodId: payload.scoringMethodId ?? 'essay_rubric_v1_ai',
          scoringMethodLabel:
            payload.scoringMethodLabel ?? 'Gemini Deep Writing Rubric v1 (0–10)',
          rawAnalysis: payload.analysis,
          versionLabel,
          existingBaselineSnapshot: isRecheck ? existingSession?.baselineSnapshot : content,
          priorRecheckCount: isRecheck ? (existingSession?.recheckCount ?? 0) + 1 : 0,
        });
      } else {
        built = runLocalEssayAnalysis({
          essay: syncedEssay,
          content,
          versionLabel,
          existingBaselineSnapshot: isRecheck ? existingSession?.baselineSnapshot : content,
          priorRecheckCount: isRecheck ? (existingSession?.recheckCount ?? 0) + 1 : 0,
        });
      }

      const freshEssay = data.essays.find((e) => e.id === selectedEssay.id) ?? syncedEssay;
      const nextAssessments = [built.assessment, ...(freshEssay.assessments ?? [])].slice(0, 20);
      const nextEntry: EssayEntry = {
        ...syncedEssay,
        revisions: freshEssay.revisions,
        assessments: nextAssessments,
        finalReadSession:
          purpose === 'final_read' ? built.finalReadSession : freshEssay.finalReadSession,
      };

      await createOrUpdateEssay(
        nextEntry,
        `Completed ${built.assessment.scoringMethodLabel} (${versionLabel}): ${built.assessment.findings.length} finding(s).`
      );

      notify({
        kind: 'success',
        title:
          purpose === 'final_read'
            ? isRecheck
              ? 'Final Read recheck completed'
              : 'Final Read ready'
            : 'Deep Essay Analysis saved',
        detail: `${built.assessment.findings.filter((f) => f.severity === 'important').length} important · ${built.assessment.findings.filter((f) => f.severity === 'minor').length} minor flag(s).`,
      });
    } catch {
      setAnalysisError('Network error while running writing analysis. Please try again.');
    } finally {
      setAnalyzingMode(null);
    }
  };

  const handleUpdateParagraphContent = (paragraphIndex: number, updatedParagraphText: string) => {
    const paras = splitIntoParagraphs(content);
    if (paragraphIndex < 0) return;
    while (paras.length <= paragraphIndex) {
      paras.push('');
    }
    paras[paragraphIndex] = updatedParagraphText;
    const nextText = paras.join('\n\n');
    setContent(nextText);
    triggerAutosave({ content: nextText });
  };

  const handleToggleFlagResolved = async (
    sectionIndex: number,
    flagId: string,
    resolved: boolean,
    resolutionNote?: string
  ) => {
    if (!selectedEssay?.finalReadSession) return;
    const now = new Date().toISOString();
    const nextSession: FinalReadSession = {
      ...selectedEssay.finalReadSession,
      updatedAt: now,
      sections: selectedEssay.finalReadSession.sections.map((sec) =>
        sec.sectionIndex !== sectionIndex
          ? sec
          : {
              ...sec,
              flags: sec.flags.map((flag) =>
                flag.id !== flagId
                  ? flag
                  : {
                      ...flag,
                      resolved,
                      resolvedAt: resolved ? now : undefined,
                      resolutionNote: resolved ? resolutionNote : flag.resolutionNote,
                    }
              ),
            }
      ),
    };
    await createOrUpdateEssay(
      {
        ...selectedEssay,
        content,
        finalReadSession: nextSession,
      },
      resolved ? 'Resolved Final Read flag.' : 'Reopened Final Read flag.'
    );
  };

  const handleSaveFindingToBlackNotebook = async (
    assessmentId: string,
    finding: EssayWeaknessFinding
  ) => {
    if (!selectedEssay) return;
    const payload = buildBlackNotebookPayloadFromEssayIssue(finding, selectedEssay);
    try {
      const resp = await fetch('/api/astra/black-notebook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!resp.ok) {
        notify({
          kind: 'error',
          title: 'Could not save to Black Notebook',
          detail: 'Server returned an error while recording this weakness.',
        });
        return;
      }
      const nextAssessments = (selectedEssay.assessments ?? []).map((a) =>
        a.id !== assessmentId
          ? a
          : {
              ...a,
              findings: a.findings.map((f) =>
                f.id === finding.id ? { ...f, blackNotebookSaved: true } : f
              ),
            }
      );
      await createOrUpdateEssay({
        ...selectedEssay,
        assessments: nextAssessments,
      });
      notify({
        kind: 'success',
        title: 'Saved to Black Notebook',
        detail: `${payload.conceptTag} is now queued for Astra multi-day reassessment.`,
      });
    } catch {
      notify({
        kind: 'error',
        title: 'Black Notebook unreachable',
        detail: 'Check your connection and retry.',
      });
    }
  };

  const handleSaveFinalReadFlagToBlackNotebook = async (
    sectionIndex: number,
    flag: FinalReadFlag
  ) => {
    if (!selectedEssay?.finalReadSession) return;
    const payload = buildBlackNotebookPayloadFromEssayIssue(flag, selectedEssay);
    try {
      const resp = await fetch('/api/astra/black-notebook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!resp.ok) {
        notify({
          kind: 'error',
          title: 'Could not save to Black Notebook',
          detail: 'Server returned an error while recording this weakness.',
        });
        return;
      }
      const nextSession: FinalReadSession = {
        ...selectedEssay.finalReadSession,
        sections: selectedEssay.finalReadSession.sections.map((sec) =>
          sec.sectionIndex !== sectionIndex
            ? sec
            : {
                ...sec,
                flags: sec.flags.map((fl) =>
                  fl.id === flag.id ? { ...fl, blackNotebookSaved: true } : fl
                ),
              }
        ),
      };
      await createOrUpdateEssay({
        ...selectedEssay,
        finalReadSession: nextSession,
      });
      notify({
        kind: 'success',
        title: 'Saved to Black Notebook',
        detail: `${payload.conceptTag} added to Astra Black Notebook for spaced reassessment.`,
      });
    } catch {
      notify({
        kind: 'error',
        title: 'Black Notebook unreachable',
        detail: 'Check your connection and retry.',
      });
    }
  };

  const handleArchiveAssessmentToJournal = async (assessment: EssayAssessmentRecord) => {
    if (!selectedEssay) return;
    const previousRevision = selectedEssay.revisions[0]?.contentSnapshot;
    const entry = buildJournalEntryFromEssayAssessment(selectedEssay, assessment, previousRevision);
    await saveJournalEntry(entry, false);
    const nextAssessments = (selectedEssay.assessments ?? []).map((a) =>
      a.id === assessment.id ? { ...a, archivedToJournal: true } : a
    );
    await createOrUpdateEssay({
      ...selectedEssay,
      assessments: nextAssessments,
    });
    notify({
      kind: 'success',
      title: 'Writing assessment archived to Journal',
      detail: `Saved "${entry.title}" with original and revised draft snapshots.`,
    });
  };

  const handleArchiveFinalReadToJournal = async (session: FinalReadSession) => {
    if (!selectedEssay) return;
    const entry = buildJournalEntryFromFinalRead(selectedEssay, session, content);
    await saveJournalEntry(entry, false);
    await createOrUpdateEssay({
      ...selectedEssay,
      finalReadSession: { ...session, archivedToJournal: true },
    });
    notify({
      kind: 'success',
      title: 'Final Read archived to Journal',
      detail: `Saved "${entry.title}" preserving both baseline and revised versions.`,
    });
  };

  const handleOpenLearningPathway = (
    pathway: 'english_literature' | 'essay_writing',
    topicLabel: string
  ) => {
    navigateTo('learning_intelligence', {
      prepDomain: pathway === 'english_literature' ? 'English' : 'Writing',
      prepTitle: `Essay Coaching · ${topicLabel}`,
      openCourse: true,
      fromSection: 'essay_studio',
      fromModuleLabel: selectedEssay?.title || 'Essay Studio',
    });
  };

  const handleJumpToEditor = (paragraphIndex?: number) => {
    setDeskTab('write');
    window.setTimeout(() => {
      const textarea = editorTextareaRef.current;
      if (!textarea) return;
      textarea.focus();
      if (paragraphIndex && paragraphIndex > 0) {
        const paras = splitIntoParagraphs(content);
        const targetPara = paras[paragraphIndex - 1];
        if (targetPara) {
          const pos = content.indexOf(targetPara.slice(0, 40));
          if (pos >= 0) {
            textarea.setSelectionRange(pos, Math.min(content.length, pos + targetPara.length));
          }
        }
      }
      textarea.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
  };

  const handleStopTimedWriting = async (markComplete: boolean) => {
    setTimerRunning(false);
    if (!selectedEssay) return;
    const mins = Math.floor(timerElapsedSec / 60);
    if (mins < 1 && !markComplete) {
      setTimerElapsedSec(0);
      setTimerRemainingSec(timerTargetMins * 60);
      return;
    }
    const delta = countWords(content) - startWordCountRef.current;
    await logEssayTimedSession(selectedEssay.id, Math.max(1, mins), delta, markComplete);
    setTimerElapsedSec(0);
    setTimerRemainingSec(timerTargetMins * 60);
  };

  const handleExportCategory = (format: 'json' | 'md') => {
    const items = data.essays.filter(
      (e) => !e.isTrashed && (categoryFilter === 'all' || e.category === categoryFilter)
    );
    if (items.length === 0) return;

    let blob: Blob;
    let filename: string;
    const slug =
      categoryFilter === 'all'
        ? 'all_essays'
        : categoryFilter.toLowerCase().replace(/[^a-z0-9]+/g, '_');

    if (format === 'json') {
      blob = new Blob([JSON.stringify(items, null, 2)], { type: 'application/json' });
      filename = `essay_studio_${slug}_${new Date().toISOString().slice(0, 10)}.json`;
    } else {
      const md = items
        .map(
          (e) =>
            `# ${e.title}\n- Category: ${e.category}\n- Status: ${EVIDENCE_STATUS_LABELS[e.status]}\n- Created: ${e.createdAt}\n- Updated: ${e.updatedAt}\n- Topic: ${e.topic}\n\n${e.content}\n\n### Resources Used\n${e.resourcesUsed.map((r) => `- ${r}`).join('\n') || 'None'}\n\n### Key Learning\n${e.keyLearning || 'None'}\n\n### Next Actions\n${e.nextActions.map((a) => `- ${a}`).join('\n') || 'None'}\n\n---\n`
        )
        .join('\n');
      blob = new Blob([md], { type: 'text/markdown' });
      filename = `essay_studio_${slug}_${new Date().toISOString().slice(0, 10)}.md`;
    }

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    notify({
      kind: 'success',
      title: `Exported ${items.length} essay(s)`,
      detail: `Saved ${filename} (${format.toUpperCase()}).`,
    });
  };

  const filteredEssays = useMemo(() => {
    return data.essays.filter((e) => {
      if (e.isTrashed !== viewTrash) return false;
      if (categoryFilter !== 'all' && e.category !== categoryFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          e.title.toLowerCase().includes(q) ||
          e.topic.toLowerCase().includes(q) ||
          e.content.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [data.essays, viewTrash, categoryFilter, searchQuery]);

  const activeCount = data.essays.filter((e) => !e.isTrashed).length;
  const trashCount = data.essays.filter((e) => e.isTrashed).length;

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6">
      <EnvironmentHero
        environment="essay"
        compact
        kicker="Quiet Writing Sanctuary · My Global Scholar Journey"
        title="Essay Studio, Deep Review & Final Read"
        description="Draft or upload personal statements, supplementals, scholarship essays, statements of purpose, and research documents with sentence-level coaching, Final Read section checks, versioned history, and writing analytics."
        actions={
          <>
            <button
              type="button"
              onClick={() => handleCreateNewEssay(false)}
              className="world-btn-brass inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-xl whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              New Document
            </button>
            <button
              type="button"
              disabled={uploadingDoc}
              onClick={() => docUploadInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-xl bg-[#FAF6F0]/18 hover:bg-[#FAF6F0]/28 text-[#FAF6EE] border border-[#EBD09B]/45 backdrop-blur-xs whitespace-nowrap cursor-pointer disabled:opacity-50"
            >
              <FileUp className="w-3.5 h-3.5" />
              {uploadingDoc ? 'Importing...' : 'Upload Essay / Doc'}
            </button>
            <input
              ref={docUploadInputRef}
              type="file"
              accept=".pdf,.docx,.txt,.md,.markdown"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) {
                  void handleUploadEssayDocument(file);
                }
              }}
            />
            <button
              type="button"
              onClick={() => handleCreateNewEssay(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-xl bg-[#FAF6F0]/14 hover:bg-[#FAF6F0]/22 text-[#FAF6EE] border border-[#E5A5B7]/40 backdrop-blur-xs whitespace-nowrap"
            >
              <Shuffle className="w-3.5 h-3.5" />
              Timed Prompt
            </button>
            <button
              type="button"
              onClick={() => setShowStudyUploadModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl bg-[#0C1022]/55 text-[#FAF6EE] border border-[#EBD09B]/25 hover:bg-[#0C1022]/80 whitespace-nowrap cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Study Material
            </button>
            <button
              type="button"
              onClick={() => handleExportCategory('md')}
              disabled={activeCount === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl bg-[#0C1022]/55 text-[#FAF6EE] border border-[#EBD09B]/25 hover:bg-[#0C1022]/80 disabled:opacity-40 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              MD
            </button>
            <button
              type="button"
              onClick={() => handleExportCategory('json')}
              disabled={activeCount === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl bg-[#0C1022]/55 text-[#FAF6EE] border border-[#EBD09B]/25 hover:bg-[#0C1022]/80 disabled:opacity-40 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              JSON
            </button>
          </>
        }
      />

      {linkedUniEssay && (
        <section className="world-panel p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs motion-tab-enter">
          <div>
            <div className="text-[11px] world-text-soft">
              Connected University Essay Preparation
            </div>
            <div className="font-semibold world-text">
              {linkedUniEssay.contextLabel ?? linkedUniEssay.universityName ?? 'Admissions Essay'}
            </div>
            <div className="text-[11px] world-text-muted mt-0.5">
              Completing or verifying a Personal Statement or Supplemental essay updates your Level 3 Essay Progress automatically (kept distinct from official portal submission).
            </div>
          </div>
          {linkedUniEssay.universityId && (
            <button
              type="button"
              onClick={() =>
                navigateTo('university_explorer', {
                  universityTab: 'level3',
                  universityId: linkedUniEssay.universityId,
                })
              }
              className="world-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Return to {linkedUniEssay.universityName?.split(' ')[0] ?? 'University'} Readiness
            </button>
          )}
        </section>
      )}

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left Writing Shelf */}
        <aside className="xl:col-span-4 space-y-3">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#7E7796]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search essays..."
                className="world-input w-full pl-8 pr-3 py-2 text-xs"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                setViewTrash((v) => !v);
                setSelectedId(null);
              }}
              className={`px-3 py-2 text-xs font-medium rounded-xl border whitespace-nowrap transition-colors ${
                viewTrash
                  ? 'border-[#B4637A]/50 text-[#A2526B] dark:text-[#E5A5B7] bg-[#B4637A]/12'
                  : 'world-btn-soft'
              }`}
            >
              Trash ({trashCount})
            </button>
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'all' | EssayCategory)}
            className="world-input w-full px-3 py-2 text-xs"
          >
            <option value="all">All Categories ({activeCount})</option>
            {ESSAY_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <div className="world-panel divide-y divide-[#72608A]/12 dark:divide-[#C4B5FD]/10 max-h-[640px] overflow-y-auto">
            {filteredEssays.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#6B6485] dark:text-[#ADA7C7]">
                {viewTrash
                  ? 'Trash is empty.'
                  : 'No writing entries yet. Click "New Essay" or "Random Timed Prompt" to open a fresh page.'}
              </div>
            ) : (
              filteredEssays.map((essay) => {
                const active = essay.id === selectedId;
                return (
                  <div
                    key={essay.id}
                    className={`p-3.5 transition-colors ${
                      active
                        ? 'bg-[#F5E8EC]/80 dark:bg-[#2A1B2E]/85'
                        : 'hover:bg-[#F5EFE6]/65 dark:hover:bg-[#19203C]/50'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedId(essay.id)}
                      className="w-full text-left space-y-1"
                    >
                      <div className="text-sm font-medium text-[#1E1B2E] dark:text-[#FAF6EE] truncate">
                        {essay.title}
                      </div>
                      <div className="text-[11px] text-[#6B6485] dark:text-[#ADA7C7] flex flex-wrap items-center gap-1.5">
                        <span>{essay.category}</span>
                        <span>·</span>
                        <span>{EVIDENCE_STATUS_LABELS[essay.status]}</span>
                        <span>·</span>
                        <span className="font-mono tabular-nums">
                          {countWords(essay.content)}
                          {essay.wordLimit ? `/${essay.wordLimit}` : ''}w
                        </span>
                        {(essay.assessments?.length ?? 0) > 0 && (
                          <>
                            <span>·</span>
                            <span className="font-mono tabular-nums">
                              {essay.assessments?.length} review{(essay.assessments?.length ?? 0) === 1 ? '' : 's'}
                            </span>
                          </>
                        )}
                      </div>
                      {essay.targetUniversityName && (
                        <div className="text-[11px] text-[#6E56A8] dark:text-[#C4B5FD] truncate">
                          {essay.targetUniversityName}
                        </div>
                      )}
                      <div className="text-[10px] font-mono text-[#8A82A3]">
                        Updated {essay.updatedAt.slice(0, 16).replace('T', ' ')}
                      </div>
                    </button>

                    {viewTrash && (
                      <div className="mt-2 flex items-center gap-2 pt-2 border-t border-[#72608A]/12 dark:border-[#C4B5FD]/10">
                        <button
                          type="button"
                          onClick={() => restoreEssay(essay.id)}
                          className="text-xs font-medium text-[#6E56A8] dark:text-[#C4B5FD] hover:underline"
                        >
                          Restore
                        </button>
                        <span className="text-[#8A82A3]">·</span>
                        <button
                          type="button"
                          onClick={async () => {
                            const ok = await requestConfirm({
                              title: 'Delete essay permanently?',
                              message: `Permanently delete "${essay.title}" and all ${essay.revisions.length} revision snapshot(s)? This cannot be undone.`,
                              confirmLabel: 'Delete Permanently',
                              tone: 'danger',
                            });
                            if (ok) {
                              await permanentlyDeleteEssay(essay.id);
                              if (selectedId === essay.id) setSelectedId(null);
                            }
                          }}
                          className="text-xs font-medium text-[#B4637A] dark:text-[#E5A5B7] hover:underline"
                        >
                          Delete Permanently
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Dedicated Essay Studio Companion Area (Desktop xl+: always visible, never obscures editor) */}
          <EssayStudioMentorCard />
        </aside>

        {/* Main Writing Desk */}
        <section className="xl:col-span-8 world-panel p-6">
          {!selectedEssay || selectedEssay.isTrashed ? (
            <EmptySanctuary
              title="Open a quiet page in your Writing Sanctuary"
              description="Every essay preserves creation and modification timestamps, versioned revision snapshots, resources used, key learning, next actions, and timed writing sessions."
              actionLabel="Create First Essay Entry"
              onAction={() => handleCreateNewEssay(false)}
            />
          ) : (
            <div key={selectedEssay.id} className="space-y-5 motion-tab-enter">
              {/* Top Editor Meta & Actions */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#72608A]/14 dark:border-[#C4B5FD]/12">
                <div className="text-xs text-[#6B6485] dark:text-[#ADA7C7] space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span>
                      Created:{' '}
                      <span className="font-mono">
                        {selectedEssay.createdAt.slice(0, 19).replace('T', ' ')}
                      </span>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-[#3F6E57] dark:text-[#8CC2A5] font-medium">
                      {(saveStateLabel.startsWith('Auto-saved') || saveStateLabel.startsWith('Synced')) && (
                        <CheckCircle2 className="w-3.5 h-3.5 world-check-pop shrink-0" />
                      )}
                      <span>{saveStateLabel}</span>
                    </span>
                  </div>
                  <div className="font-mono tabular-nums">
                    {countWords(content)}
                    {wordLimitInput.trim() && Number(wordLimitInput) > 0
                      ? ` / ${Math.round(Number(wordLimitInput))}`
                      : ''}{' '}
                    words · {selectedEssay.revisions.length} revision(s) ·{' '}
                    {(selectedEssay.assessments ?? []).length} review(s) ·{' '}
                    {selectedEssay.timedSessions.length} timed session(s)
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setDeskTab('write');
                      setShowHistoryPanel((v) => !v);
                    }}
                    className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-xl whitespace-nowrap"
                  >
                    <History className="w-3.5 h-3.5" />
                    Revisions ({selectedEssay.revisions.length})
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await trashEssay(selectedEssay.id);
                      setSelectedId(null);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-xl border border-[#B4637A]/35 text-[#A2526B] dark:text-[#E5A5B7] hover:bg-[#B4637A]/10 whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Move to Trash
                  </button>
                </div>
              </div>

              {/* 4-TAB WORKSPACE BAR: WRITE · DEEP ANALYSIS · FINAL READ · VISUAL ANALYTICS */}
              <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-[var(--world-surface-soft)] border border-[var(--world-border)]">
                {(
                  [
                    { id: 'write', label: 'Write & Draft', icon: PenLine, count: null },
                    {
                      id: 'deep_analysis',
                      label: 'Deep Analysis',
                      icon: Sparkles,
                      count: selectedEssay.assessments?.[0]?.findings.length ?? null,
                    },
                    {
                      id: 'final_read',
                      label: 'Final Read',
                      icon: FileCheck2,
                      count: selectedEssay.finalReadSession
                        ? selectedEssay.finalReadSession.sections.reduce(
                            (sum, s) => sum + s.flags.filter((f) => !f.resolved).length,
                            0
                          )
                        : null,
                    },
                    {
                      id: 'analytics',
                      label: 'Visual Analytics',
                      icon: BarChart3,
                      count: (selectedEssay.assessments ?? []).length || null,
                    },
                  ] as const
                ).map((tab) => {
                  const Icon = tab.icon;
                  const active = deskTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setDeskTab(tab.id)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        active ? 'world-btn-primary' : 'world-text-muted hover:world-text'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{tab.label}</span>
                      {tab.count !== null && (
                        <span className="font-mono tabular-nums opacity-85">· {tab.count}</span>
                      )}
                    </button>
                  );
                })}
              </div>

              {deskTab === 'deep_analysis' && (
                <EssayDeepAnalysisPanel
                  essay={selectedEssay}
                  currentContent={content}
                  analyzingMode={analyzingMode}
                  analysisError={analysisError}
                  onRunAiAnalysis={() => handleRunAnalysis('ai', 'deep_analysis')}
                  onRunLocalAnalysis={() => handleRunAnalysis('local', 'deep_analysis')}
                  onSaveFindingToBlackNotebook={handleSaveFindingToBlackNotebook}
                  onArchiveAssessmentToJournal={handleArchiveAssessmentToJournal}
                  onOpenLearningPathway={handleOpenLearningPathway}
                  onJumpToEditor={handleJumpToEditor}
                  onStartFinalRead={() => setDeskTab('final_read')}
                />
              )}

              {deskTab === 'final_read' && (
                <EssayFinalReadPanel
                  essay={selectedEssay}
                  currentContent={content}
                  analyzingMode={analyzingMode}
                  analysisError={analysisError}
                  onStartOrRecheckFinalRead={(mode) => handleRunAnalysis(mode, 'final_read')}
                  onUpdateParagraphContent={handleUpdateParagraphContent}
                  onToggleFlagResolved={handleToggleFlagResolved}
                  onSaveFlagToBlackNotebook={handleSaveFinalReadFlagToBlackNotebook}
                  onArchiveFinalReadToJournal={handleArchiveFinalReadToJournal}
                  onOpenLearningPathway={handleOpenLearningPathway}
                />
              )}

              {deskTab === 'analytics' && (
                <EssayVisualAnalyticsPanel
                  essay={selectedEssay}
                  allEssays={data.essays}
                  onOpenLearningPathway={handleOpenLearningPathway}
                />
              )}

              {deskTab === 'write' && (
                <div className="space-y-5 motion-tab-enter">
              {/* Timed Writing Bar */}
              <div className="world-inset p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="text-xs font-medium text-[#1E1B2E] dark:text-[#FAF6EE]">
                    Timed Writing Session ·{' '}
                    <span className="font-mono tabular-nums text-[#A2526B] dark:text-[#E5A5B7]">
                      {formatTimer(timerRemainingSec)}
                    </span>
                  </div>
                  {promptObj && (
                    <div className="text-[11px] text-[#6B6485] dark:text-[#ADA7C7]">
                      Suggested time: {promptObj.suggestedMinutes}m
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    disabled={timerRunning}
                    value={timerTargetMins}
                    onChange={(e) => {
                      const mins = Number(e.target.value);
                      setTimerTargetMins(mins);
                      setTimerRemainingSec(mins * 60);
                      setTimerElapsedSec(0);
                    }}
                    className="world-input px-2.5 py-1 text-xs font-mono"
                  >
                    {[15, 20, 25, 30, 45].map((m) => (
                      <option key={m} value={m}>
                        {m} min
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      if (!timerRunning && timerElapsedSec === 0) {
                        startWordCountRef.current = countWords(content);
                      }
                      setTimerRunning((r) => !r);
                    }}
                    className="world-btn-primary inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg"
                  >
                    {timerRunning ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                    {timerRunning ? 'Pause' : 'Start Timed'}
                  </button>
                  {timerElapsedSec > 0 && (
                    <button
                      type="button"
                      onClick={() => handleStopTimedWriting(false)}
                      className="world-btn-soft inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg"
                    >
                      <Square className="w-3 h-3" />
                      Log Session
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setTimerRunning(false);
                      setTimerElapsedSec(0);
                      setTimerRemainingSec(timerTargetMins * 60);
                    }}
                    className="world-btn-soft p-1.5 rounded-lg"
                    aria-label="Reset writing timer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Title, Category & Honest Status */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                <div className="md:col-span-6">
                  <label className="block text-xs text-[#6B6485] dark:text-[#ADA7C7] mb-1">
                    Essay Title
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      triggerAutosave({ title: e.target.value });
                    }}
                    className="world-input w-full px-3 py-2 text-sm font-medium"
                  />
                </div>
                <div className="md:col-span-3">
                  <label className="block text-xs text-[#6B6485] dark:text-[#ADA7C7] mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => {
                      const val = e.target.value as EssayCategory;
                      setCategory(val);
                      triggerAutosave({ category: val });
                    }}
                    className="world-input w-full px-3 py-2 text-sm"
                  >
                    {ESSAY_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="md:col-span-3">
                  <label className="block text-xs text-[#6B6485] dark:text-[#ADA7C7] mb-1">
                    Evidence Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => {
                      const val = e.target.value as EvidenceStatus;
                      setStatus(val);
                      triggerAutosave(
                        { status: val },
                        `Changed essay status to ${EVIDENCE_STATUS_LABELS[val]}.`
                      );
                    }}
                    className="world-input w-full px-3 py-2 text-sm"
                  >
                    {EVIDENCE_STATUS_ORDER.map((s) => (
                      <option key={s} value={s}>
                        {EVIDENCE_STATUS_LABELS[s]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Target University & Word Limit Row */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                <div className="md:col-span-7">
                  <label className="block text-xs text-[#6B6485] dark:text-[#ADA7C7] mb-1">
                    Target University / Institution (Optional)
                  </label>
                  <select
                    value={targetUniversityId}
                    onChange={(e) => {
                      setTargetUniversityId(e.target.value);
                      triggerAutosave({ targetUniversityId: e.target.value });
                    }}
                    className="world-input w-full px-3 py-2 text-sm"
                  >
                    <option value="">General / Not linked to one university</option>
                    {data.universities
                      .slice()
                      .sort((a, b) => a.name.localeCompare(b.name))
                      .map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name} ({u.specificCountry ?? u.country})
                        </option>
                      ))}
                  </select>
                </div>
                <div className="md:col-span-5">
                  <label className="block text-xs text-[#6B6485] dark:text-[#ADA7C7] mb-1">
                    Word Limit (Optional)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={50}
                      max={20000}
                      value={wordLimitInput}
                      onChange={(e) => {
                        setWordLimitInput(e.target.value);
                        triggerAutosave({ wordLimitInput: e.target.value });
                      }}
                      placeholder="e.g., 650"
                      className="world-input flex-1 px-3 py-2 text-sm font-mono tabular-nums"
                    />
                    {wordLimitInput.trim() && Number(wordLimitInput) > 0 && (
                      <span
                        className={`text-xs font-mono tabular-nums whitespace-nowrap ${
                          countWords(content) > Number(wordLimitInput)
                            ? 'text-[#A2526B] dark:text-[#E5A5B7] font-semibold'
                            : 'world-text-soft'
                        }`}
                      >
                        {countWords(content)} / {Math.round(Number(wordLimitInput))}w
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#6B6485] dark:text-[#ADA7C7] mb-1">
                  Topic / Actual Prompt
                </label>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => {
                    setTopic(e.target.value);
                    triggerAutosave({ topic: e.target.value });
                  }}
                  placeholder="Paste the exact admissions prompt, scholarship question, or research focus..."
                  className="world-input w-full px-3 py-2 text-sm"
                />
              </div>

              {/* Peaceful Warm Paper Main Writing Editor */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label className="block text-xs text-[#6B6485] dark:text-[#ADA7C7]">
                    Main Writing Manuscript
                    {selectedEssay.uploadedFileName ? ` · Imported from ${selectedEssay.uploadedFileName}` : ''}
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setDeskTab('deep_analysis')}
                      className="text-xs font-medium text-[var(--accent-primary)] hover:underline cursor-pointer whitespace-nowrap"
                    >
                      Analyze Writing →
                    </button>
                    <span aria-hidden="true" className="world-text-soft text-xs">·</span>
                    <button
                      type="button"
                      onClick={() => setDeskTab('final_read')}
                      className="text-xs font-medium text-[var(--accent-sage)] hover:underline cursor-pointer whitespace-nowrap"
                    >
                      Final Read →
                    </button>
                  </div>
                </div>
                <textarea
                  ref={editorTextareaRef}
                  rows={14}
                  value={content}
                  onChange={(e) => {
                    setContent(e.target.value);
                    triggerAutosave({ content: e.target.value });
                  }}
                  placeholder="Write thoughtfully and authentically here. Your manuscript auto-saves to IndexedDB..."
                  className="w-full p-5 sm:p-6 text-[15px] leading-[1.8] rounded-xl border border-[#B07E35]/22 dark:border-[#E5A5B7]/18 bg-[#FFFDFA] dark:bg-[#101427] text-[#1E1B2E] dark:text-[#F4EFE6] focus:outline-none focus:border-[#B4637A] resize-y"
                />
              </div>

              {/* Save Named Revision Bar */}
              <div className="world-inset p-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <input
                  type="text"
                  value={revisionSummary}
                  onChange={(e) => setRevisionSummary(e.target.value)}
                  placeholder="Revision summary (e.g., Tightened introduction & added concrete evidence)..."
                  className="world-input flex-1 px-3 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={handleSaveRevision}
                  className="world-btn-brass px-3.5 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap"
                >
                  Save Revision Snapshot
                </button>
              </div>

              {/* Resources Used, Key Learning, Next Actions */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                <div>
                  <label className="block text-xs text-[#6B6485] dark:text-[#ADA7C7] mb-1">
                    Resources Used (one per line)
                  </label>
                  <textarea
                    rows={3}
                    value={resourcesText}
                    onChange={(e) => {
                      setResourcesText(e.target.value);
                      triggerAutosave({ resourcesText: e.target.value });
                    }}
                    placeholder="Official guidelines, books, articles..."
                    className="world-input w-full p-2.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#6B6485] dark:text-[#ADA7C7] mb-1">
                    Key Learning
                  </label>
                  <textarea
                    rows={3}
                    value={keyLearning}
                    onChange={(e) => {
                      setKeyLearning(e.target.value);
                      triggerAutosave({ keyLearning: e.target.value });
                    }}
                    placeholder="What specific writing or structural insight did you gain?"
                    className="world-input w-full p-2.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#6B6485] dark:text-[#ADA7C7] mb-1">
                    Next Actions (one per line)
                  </label>
                  <textarea
                    rows={3}
                    value={nextActionsText}
                    onChange={(e) => {
                      setNextActionsText(e.target.value);
                      triggerAutosave({ nextActionsText: e.target.value });
                    }}
                    placeholder="Concrete next editing steps..."
                    className="world-input w-full p-2.5 text-xs"
                  />
                </div>
              </div>

              {/* Revision & Timed Session History Inspector */}
              {showHistoryPanel && (
                <div className="pt-4 border-t border-[#72608A]/14 dark:border-[#C4B5FD]/12 space-y-4 motion-tab-enter">
                  <h3 className="font-serif-display text-sm font-semibold text-[#1E1B2E] dark:text-[#FAF6EE]">
                    Revision Snapshots &amp; Timed Sessions
                  </h3>
                  {selectedEssay.revisions.length === 0 ? (
                    <div className="text-xs text-[#7E7796]">
                      No revision snapshots saved yet. Save a snapshot above to preserve versioned
                      history.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {selectedEssay.revisions.map((rev) => (
                        <div
                          key={rev.id}
                          className="world-inset p-3 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-medium text-[#1E1B2E] dark:text-[#FAF6EE]">
                              {rev.summary}
                            </div>
                            <div className="text-[11px] font-mono text-[#7E7796]">
                              {rev.timestamp.slice(0, 19).replace('T', ' ')} · {rev.wordCount} words
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setContent(rev.contentSnapshot);
                              triggerAutosave(
                                { content: rev.contentSnapshot },
                                `Restored content from revision snapshot "${rev.summary}".`
                              );
                            }}
                            className="text-xs text-[#A2526B] dark:text-[#E5A5B7] font-medium hover:underline shrink-0"
                          >
                            Restore Snapshot
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {selectedEssay.timedSessions.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-xs font-medium text-[#3C3752] dark:text-[#D5D0E6]">
                        Connected Timed Writing Sessions
                      </div>
                      {selectedEssay.timedSessions.map((s) => (
                        <div key={s.id} className="text-xs font-mono text-[#7E7796]">
                          {s.endedAt.slice(0, 16).replace('T', ' ')} — {s.durationMinutes} min ·{' '}
                          {s.wordsDelta >= 0 ? `+${s.wordsDelta}` : s.wordsDelta} words ·{' '}
                          {s.completedFullTarget ? 'Completed' : 'Attempted'}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {showStudyUploadModal && (
        <UniversalStudyUploadManager
          asModal
          defaultPathwayId="essay_writing"
          onClose={() => setShowStudyUploadModal(false)}
          onCourseGenerated={(course) => {
            setShowStudyUploadModal(false);
            notify({
              kind: 'success',
              title: 'Essay Prep Course Generated',
              detail: `Opening "${course.title}" inside the Adaptive Learning Studio.`,
            });
            navigateTo('learning_intelligence', { prepDomain: 'Writing', openCourse: true });
          }}
        />
      )}
    </div>
  );
}
