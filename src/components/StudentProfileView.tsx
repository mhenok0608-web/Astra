import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Calculator,
  Check,
  CheckCircle2,
  Database,
  Feather,
  FileText,
  FileUp,
  FlaskConical,
  GraduationCap,
  Loader2,
  MessageSquareText,
  Palette,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  UserCircle2,
} from 'lucide-react';
import { useFoundation } from '../context/FoundationContext';
import { SCHOLAR_AVATARS } from '../data/navigationConfig';
import {
  AcademicAwardRecord,
  AcademicDocumentRecord,
  AcademicEvidenceType,
  CurrentAcademicStatus,
  ScholarAvatarId,
  StudentAcademicProfile,
} from '../types/foundation';
import { EnvironmentHero } from './DesignSystem';
import { ScholarAvatarBadge } from './ScholarAvatarBadge';
import {
  EvidenceTypeInlineLabel,
  GpaCalculatorPanel,
} from './profile/GpaCalculatorPanel';
import { AcademicAssessmentPanel } from './profile/AcademicAssessmentPanel';
import { buildPersonalAcademicAssessment } from '../engine/gpaEngine';
import { createId } from '../db/indexedDb';

type ProfileWorkspaceTab = 'overview' | 'gpa' | 'tests_evidence' | 'assessment';

const ACADEMIC_STATUS_OPTIONS: CurrentAcademicStatus[] = [
  'High School / Secondary',
  'Graduated Secondary',
  'Gap Year / Pre-University',
  'Current University Undergraduate',
  'Transfer Applicant',
  'Other',
];

const EDUCATIONAL_SYSTEM_PRESETS = [
  'Ethiopian Higher Education (4.0 Scale)',
  'Ethiopian National Secondary Curriculum (ESSLCE / 0–100%)',
  'US High School / AP Curriculum',
  'International Baccalaureate (IB Diploma)',
  'Cambridge International A-Levels / IGCSE',
  'German Abitur / Studienkolleg',
  'Canadian Provincial Secondary Curriculum',
  'Chinese National Curriculum (Gaokao)',
];

const DOCUMENT_CATEGORIES: AcademicDocumentRecord['category'][] = [
  'Official Transcript',
  'Secondary Certificate / National Exam',
  'Test Score Report',
  'Award Certificate',
  'University Enrollment Letter',
  'Practice Score Sheet',
  'Other',
];

export function StudentProfileView() {
  const {
    data,
    progress,
    updateStudentProfile,
    navigateTo,
    setThemeModalOpen,
    setAiHelpOpen,
  } = useFoundation();

  const [activeTab, setActiveTab] = useState<ProfileWorkspaceTab>('overview');
  const [form, setForm] = useState<StudentAcademicProfile>(data.studentProfile);
  const [saving, setSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  // Awards form state
  const [awardTitle, setAwardTitle] = useState('');
  const [awardIssuer, setAwardIssuer] = useState('');
  const [awardLevel, setAwardLevel] = useState<AcademicAwardRecord['level']>('National');
  const [awardYear, setAwardYear] = useState(String(new Date().getFullYear()));
  const [awardSubject, setAwardSubject] = useState('');
  const [awardEvidence, setAwardEvidence] = useState<AcademicEvidenceType>('self_entered');
  const [awardDocRef, setAwardDocRef] = useState('');
  const [awardDesc, setAwardDesc] = useState('');

  // Supporting document upload state
  const [docTitle, setDocTitle] = useState('');
  const [docCategory, setDocCategory] =
    useState<AcademicDocumentRecord['category']>('Official Transcript');
  const [docIssuer, setDocIssuer] = useState('');
  const [docNotes, setDocNotes] = useState('');
  const [pendingDocFile, setPendingDocFile] = useState<{
    name: string;
    size: number;
  } | null>(null);

  const transcriptFileInputRef = useRef<HTMLInputElement | null>(null);
  const vaultDocFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setForm(data.studentProfile);
  }, [data.studentProfile]);

  const activeAvatarId: ScholarAvatarId = form.avatarId ?? 'astronomer';
  const activeAvatarMeta =
    SCHOLAR_AVATARS.find((a) => a.id === activeAvatarId) ?? SCHOLAR_AVATARS[0];

  const assessmentSummary = useMemo(
    () => buildPersonalAcademicAssessment(data.studentProfile, data.activities),
    [data.studentProfile, data.activities]
  );

  const practiceActivityScores = useMemo(
    () =>
      data.activities
        .filter((a) => {
          const ass = a.assessment;
          if (!ass) return false;
          const hasRaw =
            typeof ass.rawScore === 'number' &&
            typeof ass.maxScore === 'number' &&
            ass.maxScore > 0;
          return hasRaw || ass.totalQuestions > 0;
        })
        .sort((a, b) => b.activityDate.localeCompare(a.activityDate)),
    [data.activities]
  );

  const flashNotice = (msg: string) => {
    setSaveNotice(msg);
    window.setTimeout(() => setSaveNotice(null), 4000);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const normalizedGpaEv: AcademicEvidenceType = form.gpaVerified
        ? 'officially_verified'
        : form.transcriptFileRef?.trim()
        ? 'uploaded_unverified'
        : form.gpaEvidenceType === 'practice_assessment'
        ? 'self_entered'
        : form.gpaEvidenceType ?? 'self_entered';

      const payload: StudentAcademicProfile = {
        ...data.studentProfile,
        ...form,
        gpaEvidenceType: normalizedGpaEv,
        satEvidenceType: form.satVerified
          ? 'officially_verified'
          : form.satEvidenceType ?? 'self_entered',
        actEvidenceType: form.actVerified
          ? 'officially_verified'
          : form.actEvidenceType ?? 'self_entered',
        ieltsEvidenceType: form.ieltsVerified
          ? 'officially_verified'
          : form.ieltsEvidenceType ?? 'self_entered',
        toeflEvidenceType: form.toeflVerified
          ? 'officially_verified'
          : form.toeflEvidenceType ?? 'self_entered',
        detEvidenceType: form.detVerified
          ? 'officially_verified'
          : form.detEvidenceType ?? 'self_entered',
        germanEvidenceType: form.germanVerified
          ? 'officially_verified'
          : form.germanEvidenceType ?? 'self_entered',
        hskEvidenceType: form.hskVerified
          ? 'officially_verified'
          : form.hskEvidenceType ?? 'self_entered',
      };
      await updateStudentProfile(payload);
      flashNotice(
        'Academic Profile saved. Personal Application Assessment & University Eligibility Checks updated automatically.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleAddAward = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!awardTitle.trim() || !awardIssuer.trim()) return;
    const nextAward: AcademicAwardRecord = {
      id: createId('award'),
      title: awardTitle.trim(),
      issuer: awardIssuer.trim(),
      level: awardLevel,
      year: awardYear.trim() || String(new Date().getFullYear()),
      subjectArea: awardSubject.trim() || undefined,
      description: awardDesc.trim() || undefined,
      evidenceType: awardEvidence,
      documentRef: awardDocRef.trim() || undefined,
      createdAt: new Date().toISOString(),
    };
    const nextProfile: StudentAcademicProfile = {
      ...data.studentProfile,
      ...form,
      academicAwards: [nextAward, ...(data.studentProfile.academicAwards ?? [])],
    };
    await updateStudentProfile(nextProfile);
    setAwardTitle('');
    setAwardIssuer('');
    setAwardSubject('');
    setAwardDocRef('');
    setAwardDesc('');
    flashNotice(`Added academic award "${nextAward.title}".`);
  };

  const handleDeleteAward = async (awardId: string) => {
    const nextProfile: StudentAcademicProfile = {
      ...data.studentProfile,
      academicAwards: (data.studentProfile.academicAwards ?? []).filter(
        (a) => a.id !== awardId
      ),
    };
    await updateStudentProfile(nextProfile);
    flashNotice('Academic award removed.');
  };

  const handleAddDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!docTitle.trim() && !pendingDocFile) return;
    const isPracticeDoc = docCategory === 'Practice Score Sheet';
    const nextDoc: AcademicDocumentRecord = {
      id: createId('doc'),
      title: docTitle.trim() || pendingDocFile?.name || 'Academic Document',
      category: docCategory,
      fileName: pendingDocFile?.name || `${docTitle.trim().replace(/\s+/g, '-')}.pdf`,
      fileSizeBytes: pendingDocFile?.size,
      uploadedAt: new Date().toISOString(),
      // Uploading a document NEVER automatically marks it as officially verified
      evidenceType: isPracticeDoc ? 'practice_assessment' : 'uploaded_unverified',
      issuerOrSource: docIssuer.trim() || undefined,
      notes: docNotes.trim() || undefined,
    };
    const nextProfile: StudentAcademicProfile = {
      ...data.studentProfile,
      ...form,
      academicDocuments: [nextDoc, ...(data.studentProfile.academicDocuments ?? [])],
    };
    await updateStudentProfile(nextProfile);
    setDocTitle('');
    setDocIssuer('');
    setDocNotes('');
    setPendingDocFile(null);
    flashNotice(
      `Document "${nextDoc.title}" logged as ${
        isPracticeDoc ? 'Practice Result (Non-Official)' : 'Uploaded (Unverified)'
      }.`
    );
  };

  const handleChangeDocEvidence = async (
    docId: string,
    nextType: AcademicDocumentRecord['evidenceType']
  ) => {
    const nextDocs = (data.studentProfile.academicDocuments ?? []).map((d) =>
      d.id === docId ? { ...d, evidenceType: nextType } : d
    );
    await updateStudentProfile({
      ...data.studentProfile,
      academicDocuments: nextDocs,
    });
    flashNotice('Updated document verification classification.');
  };

  const handleDeleteDoc = async (docId: string) => {
    await updateStudentProfile({
      ...data.studentProfile,
      academicDocuments: (data.studentProfile.academicDocuments ?? []).filter(
        (d) => d.id !== docId
      ),
    });
    flashNotice('Removed document record.');
  };

  const totalHours =
    progress.totalRecordedMinutes > 0
      ? `${(progress.totalRecordedMinutes / 60).toFixed(1)} hrs`
      : '0.0 hrs';

  const nonPracticeCoursesCount = (data.studentProfile.courses ?? []).filter(
    (c) => c.evidenceType !== 'practice_assessment'
  ).length;
  const awardsList = data.studentProfile.academicAwards ?? [];
  const documentsList = data.studentProfile.academicDocuments ?? [];

  return (
    <div className="space-y-6">
      <EnvironmentHero
        environment="home"
        compact
        kicker="Personal Academic Profile & GPA Intelligence · Cosmos Legacy"
        title={
          form.displayName.trim()
            ? `${form.displayName.trim()} — Academic Profile & GPA`
            : 'Personal Academic Profile, GPA & Assessment'
        }
        description="Structured academic history, multi-system GPA calculator, strict separation of evidence types, and real performance graphs synchronized directly with University Personal Application Assessment."
        actions={
          <>
            <button
              type="button"
              onClick={() => setThemeModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-xl bg-[#FAF5EE]/15 hover:bg-[#FAF5EE]/24 text-[#FAF6EE] border border-[#F1CFD6]/35 backdrop-blur-xs transition-colors whitespace-nowrap cursor-pointer"
            >
              <Palette className="w-3.5 h-3.5" />
              Theme Studio
            </button>
            <button
              type="button"
              onClick={() => setAiHelpOpen(true)}
              className="world-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-xl whitespace-nowrap cursor-pointer"
            >
              <MessageSquareText className="w-3.5 h-3.5" />
              Open AI Help
            </button>
          </>
        }
      />

      {/* Workspace Navigation Bar + Evidence Status Strip */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[var(--world-surface-soft)] border border-[var(--world-border)]"
          role="tablist"
          aria-label="Academic Profile Workspace Tabs"
        >
          {(
            [
              { id: 'overview', label: 'Academic Profile', icon: UserCircle2 },
              {
                id: 'gpa',
                label: `GPA Calculator (${nonPracticeCoursesCount})`,
                icon: Calculator,
              },
              {
                id: 'tests_evidence',
                label: `Tests, Awards & Evidence (${awardsList.length + documentsList.length})`,
                icon: ShieldCheck,
              },
              { id: 'assessment', label: 'Assessment & Graphs', icon: BarChart3 },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-[var(--world-surface)] world-text shadow-xs border border-[var(--world-border-strong)]'
                    : 'world-text-muted hover:world-text'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Clean Unboxed Evidence Inventory Summary */}
        <div className="text-xs world-text-muted flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono tabular-nums">
          <span className="text-[var(--accent-sage)]">
            Verified: {assessmentSummary.evidenceInventory.officially_verified}
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-[var(--accent-sky)]">
            Uploaded: {assessmentSummary.evidenceInventory.uploaded_unverified}
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-[var(--accent-earth)]">
            Self-Entered: {assessmentSummary.evidenceInventory.self_entered}
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-[var(--accent-secondary)]">
            Practice: {assessmentSummary.evidenceInventory.practice_assessment}
          </span>
        </div>
      </div>

      {saveNotice && (
        <div
          role="status"
          className="world-panel px-4 py-3 text-xs text-[var(--accent-sage)] font-medium inline-flex items-center gap-2 w-full"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {saveNotice}
        </div>
      )}

      {/* TAB 1: STRUCTURED ACADEMIC PROFILE */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Scholar Identity, Avatar & Verified Portfolio Snapshot */}
          <section className="lg:col-span-4 space-y-6">
            <div className="world-panel p-6 space-y-5">
              <div className="flex items-center gap-4">
                <ScholarAvatarBadge avatarId={activeAvatarId} size="lg" />
                <div className="min-w-0">
                  <h2 className="font-serif-display text-lg font-semibold world-text truncate">
                    {form.displayName.trim() || 'Global Scholar'}
                  </h2>
                  <div className="text-xs world-text-muted">
                    {form.scholarTitle?.trim() || activeAvatarMeta.name}
                  </div>
                  <div className="text-[11px] world-text-soft mt-0.5">
                    {form.intendedMajor || 'Intended major not set'} · Entry{' '}
                    {form.targetEntryYear || 'TBD'}
                  </div>
                </div>
              </div>

              {/* Structured Academic Quick Summary */}
              <div className="world-inset p-3.5 text-xs space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="world-text-muted">Country &amp; System</span>
                  <span className="font-medium world-text text-right truncate max-w-[180px]">
                    {form.countryOfStudy?.trim() || form.nationality || 'Not recorded'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="world-text-muted">Current Status</span>
                  <span className="font-medium world-text text-right truncate max-w-[180px]">
                    {form.currentAcademicStatus || 'Not recorded'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="world-text-muted">Recorded GPA</span>
                  <span className="font-mono font-semibold tabular-nums world-text">
                    {form.reportedGpa.trim()
                      ? `${form.reportedGpa} / ${form.gpaScale}`
                      : 'Not recorded'}
                  </span>
                </div>
                <div className="pt-1.5 border-t border-[var(--world-border)] flex items-center justify-between gap-2">
                  <span className="world-text-soft text-[11px]">Transcript Status</span>
                  <EvidenceTypeInlineLabel
                    type={
                      form.gpaVerified
                        ? 'officially_verified'
                        : form.transcriptFileRef?.trim()
                        ? 'uploaded_unverified'
                        : 'self_entered'
                    }
                  />
                </div>
              </div>

              {form.bio?.trim() && (
                <p className="text-xs world-text-muted leading-relaxed pt-3 border-t border-[var(--world-border)]">
                  {form.bio.trim()}
                </p>
              )}

              {/* Avatar Persona Picker */}
              <div className="space-y-2.5 pt-3 border-t border-[var(--world-border)]">
                <div className="text-xs font-medium world-text">Scholar Avatar Emblem</div>
                <div className="grid grid-cols-3 gap-2">
                  {SCHOLAR_AVATARS.map((opt) => {
                    const selected = activeAvatarId === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, avatarId: opt.id }))}
                        aria-pressed={selected}
                        className={`p-2 rounded-xl border text-left transition-all flex flex-col items-center text-center gap-1 cursor-pointer ${
                          selected
                            ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)]'
                            : 'bg-[var(--world-surface-soft)] border-[var(--world-border)] hover:border-[var(--world-border-strong)]'
                        }`}
                      >
                        <ScholarAvatarBadge avatarId={opt.id} size="md" />
                        <div className="text-[11px] font-medium world-text leading-tight">
                          {opt.name.split(' ')[1] ?? opt.name}
                        </div>
                        {selected && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-[var(--accent-primary)]">
                            <Check className="w-3 h-3" /> Selected
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Truthful Portfolio Snapshot */}
            <div className="world-panel p-6 space-y-4">
              <div>
                <h3 className="font-serif-display text-base font-semibold world-text">
                  Verified Portfolio Snapshot
                </h3>
                <p className="text-xs world-text-muted mt-0.5">
                  Computed directly from your real IndexedDB records
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="world-inset p-3">
                  <div className="world-text-muted">Verified Study Time</div>
                  <div className="mt-1 text-base font-mono font-semibold tabular-nums world-text">
                    {totalHours}
                  </div>
                </div>
                <div className="world-inset p-3">
                  <div className="world-text-muted">Earned XP &amp; Level</div>
                  <div
                    className="mt-1 text-base font-mono font-semibold tabular-nums"
                    style={{ color: 'var(--accent-earth)' }}
                  >
                    {progress.totalXp} XP
                  </div>
                  <div className="text-[11px] world-text-soft truncate">
                    {progress.levelLabel}
                  </div>
                </div>
                <div className="world-inset p-3">
                  <div className="world-text-muted">Courses &amp; Awards</div>
                  <div className="mt-1 text-base font-mono font-semibold tabular-nums world-text">
                    {nonPracticeCoursesCount} · {awardsList.length}
                  </div>
                </div>
                <div className="world-inset p-3">
                  <div className="world-text-muted">Essays &amp; Uni Notes</div>
                  <div className="mt-1 text-base font-mono font-semibold tabular-nums world-text">
                    {data.essays.filter((e) => !e.isTrashed).length} ·{' '}
                    {data.universityNotes.length}
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-[var(--world-border)] space-y-1.5">
                <button
                  type="button"
                  onClick={() =>
                    navigateTo('university_explorer', { universityTab: 'level3' })
                  }
                  className="w-full world-btn-soft px-3.5 py-2 text-xs font-medium rounded-xl flex items-center justify-between cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <GraduationCap className="w-3.5 h-3.5 text-[var(--accent-secondary)]" />
                    Personal Application Assessment (Level 3)
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 world-text-soft" />
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('essay_studio')}
                  className="w-full world-btn-soft px-3.5 py-2 text-xs font-medium rounded-xl flex items-center justify-between cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <Feather className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                    Open Essay Studio
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 world-text-soft" />
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('data_vault')}
                  className="w-full world-btn-soft px-3.5 py-2 text-xs font-medium rounded-xl flex items-center justify-between cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <Database className="w-3.5 h-3.5 text-[var(--accent-sage)]" />
                    Backup &amp; Verification Vault
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 world-text-soft" />
                </button>
              </div>
            </div>
          </section>

          {/* Right Column: Structured Academic Profile Form */}
          <section className="lg:col-span-8 world-panel p-6">
            <form onSubmit={handleSave} className="space-y-6 text-xs">
              {/* Section 01: Scholar Identity */}
              <div className="space-y-3.5">
                <div>
                  <h2 className="font-serif-display text-lg font-semibold world-text">
                    01. Scholar Identity &amp; Target Pathway
                  </h2>
                  <p className="text-xs world-text-muted mt-0.5">
                    Leave unknown fields blank. Your changes immediately update University Level 3 Requirement Checks.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block world-text-muted mb-1">Display Name</label>
                    <input
                      type="text"
                      value={form.displayName}
                      onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                      placeholder="Your name or preferred scholar name"
                      className="world-input w-full px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block world-text-muted mb-1">Scholar Title / Focus</label>
                    <input
                      type="text"
                      value={form.scholarTitle ?? ''}
                      onChange={(e) => setForm({ ...form, scholarTitle: e.target.value })}
                      placeholder={activeAvatarMeta.name}
                      className="world-input w-full px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block world-text-muted mb-1">
                    Personal Academic Mission / Bio
                  </label>
                  <textarea
                    rows={2}
                    value={form.bio ?? ''}
                    onChange={(e) => setForm({ ...form, bio: e.target.value })}
                    placeholder="Briefly describe your curiosity across computer science, science, or global admissions goals..."
                    className="world-input w-full p-2.5 text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block world-text-muted mb-1">Intended Major</label>
                    <input
                      type="text"
                      value={form.intendedMajor}
                      onChange={(e) => setForm({ ...form, intendedMajor: e.target.value })}
                      placeholder="e.g., Computer Science"
                      className="world-input w-full px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block world-text-muted mb-1">Target Entry Year</label>
                    <input
                      type="text"
                      value={form.targetEntryYear}
                      onChange={(e) =>
                        setForm({ ...form, targetEntryYear: e.target.value })
                      }
                      placeholder="e.g., 2027"
                      className="world-input w-full px-3 py-2 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block world-text-muted mb-1">
                      Confirmed Recommenders
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={10}
                      value={form.recommendersIdentified}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          recommendersIdentified: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="world-input w-full px-3 py-2 font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Section 02: Country & Educational System */}
              <div className="pt-5 border-t border-[var(--world-border)] space-y-3.5">
                <div>
                  <h3 className="font-serif-display text-base font-semibold world-text">
                    02. Country &amp; Educational System
                  </h3>
                  <p className="text-xs world-text-muted mt-0.5">
                    Identifies your home educational framework so foreign university equivalency and eligibility rules stay accurate.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block world-text-muted mb-1">
                      Nationality / Citizenship
                    </label>
                    <input
                      type="text"
                      value={form.nationality}
                      onChange={(e) => setForm({ ...form, nationality: e.target.value })}
                      placeholder="e.g., Ethiopian"
                      className="world-input w-full px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block world-text-muted mb-1">Country of Study</label>
                    <input
                      type="text"
                      list="country-study-list"
                      value={form.countryOfStudy ?? ''}
                      onChange={(e) =>
                        setForm({ ...form, countryOfStudy: e.target.value })
                      }
                      placeholder="e.g., Ethiopia, USA, Canada, Germany..."
                      className="world-input w-full px-3 py-2"
                    />
                    <datalist id="country-study-list">
                      <option value="Ethiopia" />
                      <option value="United States" />
                      <option value="Canada" />
                      <option value="Germany" />
                      <option value="China" />
                      <option value="United Kingdom" />
                      <option value="Kenya" />
                      <option value="South Africa" />
                    </datalist>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block world-text-muted mb-1">
                      Educational System
                    </label>
                    <input
                      type="text"
                      list="educational-system-list"
                      value={form.educationalSystem ?? ''}
                      onChange={(e) =>
                        setForm({ ...form, educationalSystem: e.target.value })
                      }
                      placeholder="e.g., Ethiopian Higher Education (4.0 Scale)"
                      className="world-input w-full px-3 py-2"
                    />
                    <datalist id="educational-system-list">
                      {EDUCATIONAL_SYSTEM_PRESETS.map((sys) => (
                        <option key={sys} value={sys} />
                      ))}
                    </datalist>
                  </div>
                  <div>
                    <label className="block world-text-muted mb-1">
                      Curriculum / Exam Track
                    </label>
                    <input
                      type="text"
                      value={form.curriculumType}
                      onChange={(e) =>
                        setForm({ ...form, curriculumType: e.target.value })
                      }
                      placeholder="e.g., Natural Science / ESSLCE, IB, A-Level, AP"
                      className="world-input w-full px-3 py-2"
                    />
                  </div>
                </div>
              </div>

              {/* Section 03: Current University & Academic Status */}
              <div className="pt-5 border-t border-[var(--world-border)] space-y-3.5">
                <div>
                  <h3 className="font-serif-display text-base font-semibold world-text">
                    03. Current University &amp; Academic Status
                  </h3>
                  <p className="text-xs world-text-muted mt-0.5">
                    Determines whether first-year or transfer admission requirements apply at target universities.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block world-text-muted mb-1">
                      Current Academic Status
                    </label>
                    <select
                      value={form.currentAcademicStatus ?? ''}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          currentAcademicStatus:
                            (e.target.value as CurrentAcademicStatus) || undefined,
                        })
                      }
                      className="world-input w-full px-3 py-2"
                    >
                      <option value="">Select current status...</option>
                      {ACADEMIC_STATUS_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block world-text-muted mb-1">
                      Current University or School
                    </label>
                    <input
                      type="text"
                      value={form.currentInstitution ?? ''}
                      onChange={(e) =>
                        setForm({ ...form, currentInstitution: e.target.value })
                      }
                      placeholder="e.g., Addis Ababa University, AASTU, or High School"
                      className="world-input w-full px-3 py-2"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block world-text-muted mb-1">
                      Current Program / Stream
                    </label>
                    <input
                      type="text"
                      value={form.currentProgramOrTrack ?? ''}
                      onChange={(e) =>
                        setForm({ ...form, currentProgramOrTrack: e.target.value })
                      }
                      placeholder="e.g., BSc Computer Science / Freshman Engineering"
                      className="world-input w-full px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block world-text-muted mb-1">
                      Current Year / Level
                    </label>
                    <input
                      type="text"
                      value={form.currentAcademicYear ?? ''}
                      onChange={(e) =>
                        setForm({ ...form, currentAcademicYear: e.target.value })
                      }
                      placeholder="e.g., Year 1 Semester 2 / Grade 12"
                      className="world-input w-full px-3 py-2"
                    />
                  </div>
                </div>
              </div>

              {/* Section 04: Secondary-School History & Qualifications */}
              <div className="pt-5 border-t border-[var(--world-border)] space-y-3.5">
                <div>
                  <h3 className="font-serif-display text-base font-semibold world-text">
                    04. Secondary-School History &amp; Qualifications
                  </h3>
                  <p className="text-xs world-text-muted mt-0.5">
                    Record your high school, national leaving exam (e.g., ESSLCE), or diploma details alongside evidence type.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div className="sm:col-span-2">
                    <label className="block world-text-muted mb-1">
                      Secondary School Name
                    </label>
                    <input
                      type="text"
                      value={form.secondarySchoolName ?? ''}
                      onChange={(e) =>
                        setForm({ ...form, secondarySchoolName: e.target.value })
                      }
                      placeholder="e.g., St. Joseph School / Menelik II Preparatory"
                      className="world-input w-full px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block world-text-muted mb-1">Graduation Year</label>
                    <input
                      type="text"
                      value={form.secondaryGraduationYear ?? ''}
                      onChange={(e) =>
                        setForm({ ...form, secondaryGraduationYear: e.target.value })
                      }
                      placeholder="e.g., 2025"
                      className="world-input w-full px-3 py-2 font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block world-text-muted mb-1">City &amp; Country</label>
                    <input
                      type="text"
                      value={form.secondarySchoolLocation ?? ''}
                      onChange={(e) =>
                        setForm({ ...form, secondarySchoolLocation: e.target.value })
                      }
                      placeholder="e.g., Addis Ababa, Ethiopia"
                      className="world-input w-full px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block world-text-muted mb-1">
                      Secondary Qualification
                    </label>
                    <input
                      type="text"
                      value={form.secondaryQualification ?? ''}
                      onChange={(e) =>
                        setForm({ ...form, secondaryQualification: e.target.value })
                      }
                      placeholder="e.g., ESSLCE / IB Diploma / A-Levels"
                      className="world-input w-full px-3 py-2"
                    />
                  </div>
                  <div>
                    <label className="block world-text-muted mb-1">
                      Exam Result (Native Scale)
                    </label>
                    <input
                      type="text"
                      value={form.secondaryExamScore ?? ''}
                      onChange={(e) =>
                        setForm({ ...form, secondaryExamScore: e.target.value })
                      }
                      placeholder="e.g., 565 / 600 or 41 / 45"
                      className="world-input w-full px-3 py-2 font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block world-text-muted mb-1">
                      Secondary Qualification Evidence Type
                    </label>
                    <select
                      value={form.secondaryEvidenceType ?? 'self_entered'}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          secondaryEvidenceType: e.target.value as AcademicEvidenceType,
                        })
                      }
                      className="world-input w-full px-3 py-2"
                    >
                      <option value="self_entered">Self-Entered Information</option>
                      <option value="uploaded_unverified">
                        Uploaded Certificate (Unverified)
                      </option>
                      <option value="officially_verified">
                        Officially Verified Document
                      </option>
                    </select>
                  </div>
                  <div>
                    <label className="block world-text-muted mb-1">
                      Certificate / Result File Reference
                    </label>
                    <input
                      type="text"
                      value={form.secondaryDocumentRef ?? ''}
                      onChange={(e) =>
                        setForm({ ...form, secondaryDocumentRef: e.target.value })
                      }
                      placeholder="e.g., ESSLCE-Certificate-2025.pdf"
                      className="world-input w-full px-3 py-2"
                    />
                  </div>
                </div>
              </div>

              {/* Section 05: Summary GPA & Transcript Verification */}
              <div className="pt-5 border-t border-[var(--world-border)] space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-serif-display text-base font-semibold world-text">
                      05. Summary GPA &amp; Official Transcript Status
                    </h3>
                    <p className="text-xs world-text-muted mt-0.5">
                      Use the GPA Calculator tab to enter individual courses and preserve term history, or update your native summary GPA here.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('gpa')}
                    className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer"
                  >
                    <Calculator className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                    Open GPA Calculator
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block world-text-muted mb-1">Reported Native GPA</label>
                    <input
                      type="text"
                      value={form.reportedGpa}
                      onChange={(e) => setForm({ ...form, reportedGpa: e.target.value })}
                      placeholder="e.g., 3.88 or 94%"
                      className="world-input w-full px-3 py-2 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block world-text-muted mb-1">Grading Scale</label>
                    <input
                      type="text"
                      value={form.gpaScale}
                      onChange={(e) => setForm({ ...form, gpaScale: e.target.value })}
                      placeholder="e.g., 4.0 (Ethiopian) or 100%"
                      className="world-input w-full px-3 py-2 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block world-text-muted mb-1">
                      Transcript Reference (Uploaded ≠ Verified)
                    </label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={form.transcriptFileRef ?? ''}
                        onChange={(e) =>
                          setForm({ ...form, transcriptFileRef: e.target.value })
                        }
                        placeholder="Transcript.pdf"
                        className="world-input w-full px-2.5 py-2"
                      />
                      <button
                        type="button"
                        onClick={() => transcriptFileInputRef.current?.click()}
                        className="world-btn-soft px-2.5 py-2 rounded-lg shrink-0 cursor-pointer"
                        title="Attach transcript file reference"
                        aria-label="Attach transcript file reference"
                      >
                        <FileUp className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                      </button>
                      <input
                        ref={transcriptFileInputRef}
                        type="file"
                        accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const today = new Date().toISOString().slice(0, 10);
                          setForm((prev) => ({
                            ...prev,
                            transcriptFileRef: `${file.name} (Uploaded ${today})`,
                            gpaEvidenceType: 'uploaded_unverified',
                            gpaVerified: false,
                          }));
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-4 pt-1">
                  <label className="flex items-center gap-2 world-text cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.gpaVerified}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          gpaVerified: e.target.checked,
                          gpaEvidenceType: e.target.checked
                            ? 'officially_verified'
                            : form.transcriptFileRef?.trim()
                            ? 'uploaded_unverified'
                            : 'self_entered',
                        })
                      }
                    />
                    Official school / university transcript verified (separate from local upload)
                  </label>
                  <label className="flex items-center gap-2 world-text cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.financialAidNeeded}
                      onChange={(e) =>
                        setForm({ ...form, financialAidNeeded: e.target.checked })
                      }
                    />
                    Requires international financial aid / scholarship
                  </label>
                </div>
              </div>

              <div className="pt-4 border-t border-[var(--world-border)] flex flex-wrap items-center justify-between gap-3">
                <span className="text-[11px] world-text-soft font-mono tabular-nums">
                  Last saved:{' '}
                  {data.studentProfile.updatedAt
                    ? data.studentProfile.updatedAt.slice(0, 16).replace('T', ' ')
                    : 'Not saved yet'}
                </span>
                <button
                  type="submit"
                  disabled={saving}
                  className="world-btn-primary inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-medium rounded-xl whitespace-nowrap disabled:opacity-60 cursor-pointer"
                >
                  {saving ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Save className="w-3.5 h-3.5" />
                  )}
                  {saving ? 'Saving Academic Profile...' : 'Save Academic Profile'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {/* TAB 2: DEDICATED GPA CALCULATOR & COURSE LEDGER */}
      {activeTab === 'gpa' && (
        <GpaCalculatorPanel
          profile={data.studentProfile}
          onSaveProfile={updateStudentProfile}
        />
      )}

      {/* TAB 3: STANDARDIZED TESTS, ACADEMIC AWARDS & SUPPORTING DOCUMENTS */}
      {activeTab === 'tests_evidence' && (
        <div className="space-y-6">
          {/* Official / Self-Entered Standardized Tests */}
          <section className="world-panel p-6 space-y-5">
            <div>
              <h2 className="font-serif-display text-xl font-semibold world-text">
                Standardized Test Scores (Official &amp; Self-Entered)
              </h2>
              <p className="text-xs world-text-muted mt-0.5">
                Enter only real official or self-reported test sittings here. Practice mock tests from Learning Academy are displayed separately below and never counted as official scores.
              </p>
            </div>

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* SAT */}
                <div className="world-inset p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="font-medium world-text">SAT (400–1600)</label>
                    <EvidenceTypeInlineLabel
                      type={
                        form.satVerified
                          ? 'officially_verified'
                          : form.satEvidenceType ?? 'self_entered'
                      }
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min={400}
                      max={1600}
                      value={form.satScore ?? ''}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          satScore: e.target.value ? Number(e.target.value) : null,
                        })
                      }
                      placeholder="Total score"
                      className="world-input px-2.5 py-1.5 font-mono"
                    />
                    <input
                      type="date"
                      value={form.satDate ?? ''}
                      onChange={(e) => setForm({ ...form, satDate: e.target.value })}
                      className="world-input px-2 py-1.5 font-mono"
                    />
                  </div>
                  <input
                    type="text"
                    value={form.satSubscores ?? ''}
                    onChange={(e) => setForm({ ...form, satSubscores: e.target.value })}
                    placeholder="Subscores (e.g., Math 780 / RW 710)"
                    className="world-input w-full px-2.5 py-1.5"
                  />
                  <label className="flex items-center gap-2 world-text-muted cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.satVerified}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          satVerified: e.target.checked,
                          satEvidenceType: e.target.checked
                            ? 'officially_verified'
                            : 'self_entered',
                        })
                      }
                    />
                    Official College Board score report verified
                  </label>
                </div>

                {/* ACT */}
                <div className="world-inset p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="font-medium world-text">ACT Composite (1–36)</label>
                    <EvidenceTypeInlineLabel
                      type={
                        form.actVerified
                          ? 'officially_verified'
                          : form.actEvidenceType ?? 'self_entered'
                      }
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min={1}
                      max={36}
                      value={form.actScore ?? ''}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          actScore: e.target.value ? Number(e.target.value) : null,
                        })
                      }
                      placeholder="Composite"
                      className="world-input px-2.5 py-1.5 font-mono"
                    />
                    <input
                      type="date"
                      value={form.actDate ?? ''}
                      onChange={(e) => setForm({ ...form, actDate: e.target.value })}
                      className="world-input px-2 py-1.5 font-mono"
                    />
                  </div>
                  <label className="flex items-center gap-2 world-text-muted cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={Boolean(form.actVerified)}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          actVerified: e.target.checked,
                          actEvidenceType: e.target.checked
                            ? 'officially_verified'
                            : 'self_entered',
                        })
                      }
                    />
                    Official ACT score report verified
                  </label>
                </div>

                {/* IELTS */}
                <div className="world-inset p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="font-medium world-text">IELTS Academic (0–9)</label>
                    <EvidenceTypeInlineLabel
                      type={
                        form.ieltsVerified
                          ? 'officially_verified'
                          : form.ieltsEvidenceType ?? 'self_entered'
                      }
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      step="0.5"
                      min={0}
                      max={9}
                      value={form.ieltsScore ?? ''}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          ieltsScore: e.target.value ? Number(e.target.value) : null,
                        })
                      }
                      placeholder="Overall band"
                      className="world-input px-2.5 py-1.5 font-mono"
                    />
                    <input
                      type="date"
                      value={form.ieltsDate ?? ''}
                      onChange={(e) => setForm({ ...form, ieltsDate: e.target.value })}
                      className="world-input px-2 py-1.5 font-mono"
                    />
                  </div>
                  <input
                    type="text"
                    value={form.ieltsSubscores ?? ''}
                    onChange={(e) => setForm({ ...form, ieltsSubscores: e.target.value })}
                    placeholder="Bands (e.g., L 8.0, R 8.0, W 7.0, S 7.5)"
                    className="world-input w-full px-2.5 py-1.5"
                  />
                  <label className="flex items-center gap-2 world-text-muted cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.ieltsVerified}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          ieltsVerified: e.target.checked,
                          ieltsEvidenceType: e.target.checked
                            ? 'officially_verified'
                            : 'self_entered',
                        })
                      }
                    />
                    Official TRF certificate verified
                  </label>
                </div>

                {/* TOEFL */}
                <div className="world-inset p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="font-medium world-text">TOEFL iBT (0–120)</label>
                    <EvidenceTypeInlineLabel
                      type={
                        form.toeflVerified
                          ? 'officially_verified'
                          : form.toeflEvidenceType ?? 'self_entered'
                      }
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min={0}
                      max={120}
                      value={form.toeflScore ?? ''}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          toeflScore: e.target.value ? Number(e.target.value) : null,
                        })
                      }
                      placeholder="Total score"
                      className="world-input px-2.5 py-1.5 font-mono"
                    />
                    <input
                      type="date"
                      value={form.toeflDate ?? ''}
                      onChange={(e) => setForm({ ...form, toeflDate: e.target.value })}
                      className="world-input px-2 py-1.5 font-mono"
                    />
                  </div>
                  <input
                    type="text"
                    value={form.toeflSubscores ?? ''}
                    onChange={(e) => setForm({ ...form, toeflSubscores: e.target.value })}
                    placeholder="Subscores (R/L/S/W)"
                    className="world-input w-full px-2.5 py-1.5"
                  />
                  <label className="flex items-center gap-2 world-text-muted cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(form.toeflVerified)}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          toeflVerified: e.target.checked,
                          toeflEvidenceType: e.target.checked
                            ? 'officially_verified'
                            : 'self_entered',
                        })
                      }
                    />
                    Official ETS report verified
                  </label>
                </div>

                {/* Duolingo English Test */}
                <div className="world-inset p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="font-medium world-text">
                      Duolingo English Test (10–160)
                    </label>
                    <EvidenceTypeInlineLabel
                      type={
                        form.detVerified
                          ? 'officially_verified'
                          : form.detEvidenceType ?? 'self_entered'
                      }
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      min={10}
                      max={160}
                      value={form.detScore ?? ''}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          detScore: e.target.value ? Number(e.target.value) : null,
                        })
                      }
                      placeholder="Overall score"
                      className="world-input px-2.5 py-1.5 font-mono"
                    />
                    <input
                      type="date"
                      value={form.detDate ?? ''}
                      onChange={(e) => setForm({ ...form, detDate: e.target.value })}
                      className="world-input px-2 py-1.5 font-mono"
                    />
                  </div>
                  <label className="flex items-center gap-2 world-text-muted cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={form.detVerified}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          detVerified: e.target.checked,
                          detEvidenceType: e.target.checked
                            ? 'officially_verified'
                            : 'self_entered',
                        })
                      }
                    />
                    Official DET certificate verified
                  </label>
                </div>

                {/* German & Chinese Language Certifications */}
                <div className="world-inset p-4 space-y-2.5">
                  <div className="font-medium world-text">
                    German (TestDaF / DSH) &amp; Chinese (HSK)
                  </div>
                  <div className="space-y-1.5">
                    <input
                      type="text"
                      value={form.germanLevel ?? ''}
                      onChange={(e) => setForm({ ...form, germanLevel: e.target.value })}
                      placeholder="German (e.g., B2 or TestDaF 4x4)"
                      className="world-input w-full px-2.5 py-1.5"
                    />
                    <label className="flex items-center gap-2 world-text-muted cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(form.germanVerified)}
                        onChange={(e) =>
                          setForm({ ...form, germanVerified: e.target.checked })
                        }
                      />
                      German certificate verified
                    </label>
                  </div>
                  <div className="space-y-1.5 pt-1 border-t border-[var(--world-border)]">
                    <input
                      type="text"
                      value={form.hskLevel ?? ''}
                      onChange={(e) => setForm({ ...form, hskLevel: e.target.value })}
                      placeholder="Chinese HSK (e.g., HSK 5)"
                      className="world-input w-full px-2.5 py-1.5"
                    />
                    <label className="flex items-center gap-2 world-text-muted cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(form.hskVerified)}
                        onChange={(e) =>
                          setForm({ ...form, hskVerified: e.target.checked })
                        }
                      />
                      HSK certificate verified
                    </label>
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="world-btn-primary inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-medium whitespace-nowrap cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  {saving ? 'Saving Test Scores...' : 'Save Standardized Test Scores'}
                </button>
              </div>
            </form>
          </section>

          {/* Strictly Separated Practice Assessment Results Log */}
          <section className="world-panel p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-serif-display text-base font-semibold world-text inline-flex items-center gap-2">
                  <FlaskConical className="w-4 h-4 text-[var(--accent-secondary)]" />
                  Practice Assessment Results (Strictly Non-Official)
                </h3>
                <p className="text-xs world-text-muted mt-0.5">
                  Logged automatically from Learning Academy drills and mock tests. Never substituted for official transcripts or official test reports.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigateTo('learning_intelligence')}
                className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                Open Learning Academy
              </button>
            </div>

            {practiceActivityScores.length === 0 ? (
              <div className="world-inset p-5 text-xs world-text-muted">
                No scored practice assessments logged yet. Practice drills completed in Mathematics Mastery, SAT Practice, or IELTS/DET Prep appear here automatically.
              </div>
            ) : (
              <div className="divide-y divide-[var(--world-border)] text-xs">
                {practiceActivityScores.slice(0, 8).map((act) => {
                  const ass = act.assessment!;
                  const hasRaw =
                    typeof ass.rawScore === 'number' &&
                    typeof ass.maxScore === 'number' &&
                    ass.maxScore > 0;
                  const scoreVal = hasRaw ? ass.rawScore! : ass.correctCount;
                  const maxVal = hasRaw ? ass.maxScore! : ass.totalQuestions;
                  const pct = Math.round((scoreVal / (maxVal || 1)) * 100);
                  return (
                    <div
                      key={act.id}
                      className="py-2.5 flex flex-wrap items-center justify-between gap-2"
                    >
                      <div>
                        <div className="font-medium world-text">{act.title}</div>
                        <div className="text-[11px] world-text-soft font-mono tabular-nums">
                          {ass.domain} · {act.activityDate}
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <EvidenceTypeInlineLabel type="practice_assessment" />
                        <span className="font-mono font-semibold tabular-nums world-text">
                          {scoreVal}/{maxVal} ({pct}%)
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Academic Awards & Supporting Evidence Vault */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Academic Awards */}
            <section className="lg:col-span-6 world-panel p-6 space-y-4">
              <div>
                <h3 className="font-serif-display text-base font-semibold world-text inline-flex items-center gap-2">
                  <Award className="w-4 h-4 text-[var(--accent-earth)]" />
                  Academic Awards &amp; Honors
                </h3>
                <p className="text-xs world-text-muted mt-0.5">
                  Record olympiads, dean&apos;s lists, national exam honors, or merit distinctions with explicit evidence status.
                </p>
              </div>

              <form onSubmit={handleAddAward} className="space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={awardTitle}
                    onChange={(e) => setAwardTitle(e.target.value)}
                    placeholder="Award title (e.g., National Math Olympiad)"
                    className="world-input px-3 py-2"
                  />
                  <input
                    type="text"
                    value={awardIssuer}
                    onChange={(e) => setAwardIssuer(e.target.value)}
                    placeholder="Issuing institution / organization"
                    className="world-input px-3 py-2"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  <select
                    value={awardLevel}
                    onChange={(e) =>
                      setAwardLevel(e.target.value as AcademicAwardRecord['level'])
                    }
                    className="world-input px-2.5 py-2"
                  >
                    <option value="School">School</option>
                    <option value="Regional">Regional</option>
                    <option value="National">National</option>
                    <option value="International">International</option>
                  </select>
                  <input
                    type="text"
                    value={awardYear}
                    onChange={(e) => setAwardYear(e.target.value)}
                    placeholder="Year"
                    className="world-input px-2.5 py-2 font-mono"
                  />
                  <input
                    type="text"
                    value={awardSubject}
                    onChange={(e) => setAwardSubject(e.target.value)}
                    placeholder="Subject area"
                    className="world-input px-2.5 py-2"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <select
                    value={awardEvidence}
                    onChange={(e) =>
                      setAwardEvidence(e.target.value as AcademicEvidenceType)
                    }
                    className="world-input px-2.5 py-2"
                  >
                    <option value="self_entered">Self-Entered Information</option>
                    <option value="uploaded_unverified">
                      Uploaded Certificate (Unverified)
                    </option>
                    <option value="officially_verified">
                      Officially Verified Award
                    </option>
                  </select>
                  <input
                    type="text"
                    value={awardDocRef}
                    onChange={(e) => setAwardDocRef(e.target.value)}
                    placeholder="Certificate ref (optional)"
                    className="world-input px-3 py-2"
                  />
                </div>
                <input
                  type="text"
                  value={awardDesc}
                  onChange={(e) => setAwardDesc(e.target.value)}
                  placeholder="Brief factual context (rank, selection pool, or distinction)"
                  className="world-input w-full px-3 py-2"
                />
                <button
                  type="submit"
                  className="world-btn-soft inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-medium whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                  Add Academic Award
                </button>
              </form>

              {awardsList.length === 0 ? (
                <div className="world-inset p-4 text-xs world-text-muted">
                  No academic awards recorded yet. Only real earned honors should be entered here.
                </div>
              ) : (
                <div className="divide-y divide-[var(--world-border)] text-xs">
                  {awardsList.map((aw) => (
                    <div
                      key={aw.id}
                      className="py-3 flex items-start justify-between gap-3"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="font-medium world-text">{aw.title}</div>
                        <div className="text-[11px] world-text-muted">
                          {aw.issuer} · {aw.level} · {aw.year}
                          {aw.subjectArea ? ` · ${aw.subjectArea}` : ''}
                        </div>
                        {aw.description && (
                          <div className="text-[11px] world-text-soft">{aw.description}</div>
                        )}
                        <div className="pt-1 flex flex-wrap items-center gap-2">
                          <EvidenceTypeInlineLabel type={aw.evidenceType} />
                          {aw.documentRef && (
                            <span className="text-[11px] world-text-soft font-mono">
                              · {aw.documentRef}
                            </span>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteAward(aw.id)}
                        className="p-1.5 rounded-lg world-text-muted hover:text-[var(--accent-primary)] cursor-pointer shrink-0"
                        aria-label={`Delete award ${aw.title}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Supporting Academic Documents */}
            <section className="lg:col-span-6 world-panel p-6 space-y-4">
              <div>
                <h3 className="font-serif-display text-base font-semibold world-text inline-flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[var(--accent-sky)]" />
                  Supporting Evidence &amp; Documents
                </h3>
                <p className="text-xs world-text-muted mt-0.5">
                  Attached files start as <strong className="world-text">Uploaded (Unverified)</strong>. Mark a document Officially Verified only after institutional or exam-board confirmation.
                </p>
              </div>

              <form onSubmit={handleAddDocument} className="space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={docTitle}
                    onChange={(e) => setDocTitle(e.target.value)}
                    placeholder="Document title (e.g., Year 1 Official Transcript)"
                    className="world-input px-3 py-2"
                  />
                  <select
                    value={docCategory}
                    onChange={(e) =>
                      setDocCategory(
                        e.target.value as AcademicDocumentRecord['category']
                      )
                    }
                    className="world-input px-2.5 py-2"
                  >
                    {DOCUMENT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    value={docIssuer}
                    onChange={(e) => setDocIssuer(e.target.value)}
                    placeholder="Issuer (e.g., Registrar, MoE, College Board)"
                    className="world-input px-3 py-2"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => vaultDocFileInputRef.current?.click()}
                      className="world-btn-soft flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg font-medium whitespace-nowrap cursor-pointer"
                    >
                      <FileUp className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                      {pendingDocFile ? pendingDocFile.name : 'Select File'}
                    </button>
                    <input
                      ref={vaultDocFileInputRef}
                      type="file"
                      accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setPendingDocFile({ name: file.name, size: file.size });
                        if (!docTitle.trim()) {
                          setDocTitle(file.name.replace(/\.[^.]+$/, ''));
                        }
                      }}
                    />
                  </div>
                </div>

                <input
                  type="text"
                  value={docNotes}
                  onChange={(e) => setDocNotes(e.target.value)}
                  placeholder="Optional verification note or credential reference number"
                  className="world-input w-full px-3 py-2"
                />

                <button
                  type="submit"
                  className="world-btn-soft inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-medium whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5 text-[var(--accent-sky)]" />
                  Record Supporting Document
                </button>
              </form>

              {documentsList.length === 0 ? (
                <div className="world-inset p-4 text-xs world-text-muted">
                  No supporting academic documents recorded yet. Attach transcripts, ESSLCE certificates, test reports, or award PDFs above.
                </div>
              ) : (
                <div className="divide-y divide-[var(--world-border)] text-xs">
                  {documentsList.map((doc) => (
                    <div
                      key={doc.id}
                      className="py-3 flex flex-wrap items-start justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="font-medium world-text">{doc.title}</div>
                        <div className="text-[11px] world-text-muted">
                          {doc.category} · {doc.fileName}
                          {doc.issuerOrSource ? ` · ${doc.issuerOrSource}` : ''}
                        </div>
                        <EvidenceTypeInlineLabel type={doc.evidenceType} />
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <select
                          value={doc.evidenceType}
                          onChange={(e) =>
                            handleChangeDocEvidence(
                              doc.id,
                              e.target.value as AcademicDocumentRecord['evidenceType']
                            )
                          }
                          aria-label={`Verification status for ${doc.title}`}
                          className="world-input px-2 py-1 text-[11px]"
                        >
                          <option value="uploaded_unverified">Uploaded (Unverified)</option>
                          <option value="officially_verified">Officially Verified</option>
                          <option value="practice_assessment">Practice Only</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => handleDeleteDoc(doc.id)}
                          className="p-1.5 rounded-lg world-text-muted hover:text-[var(--accent-primary)] cursor-pointer"
                          aria-label={`Delete document ${doc.title}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* TAB 4: ACADEMIC ASSESSMENT & REAL PERFORMANCE GRAPHS */}
      {activeTab === 'assessment' && (
        <AcademicAssessmentPanel
          profile={data.studentProfile}
          activities={data.activities}
          onSwitchProfileTab={(target) => setActiveTab(target)}
          onOpenLevel3Assessment={() =>
            navigateTo('university_explorer', { universityTab: 'level3' })
          }
        />
      )}
    </div>
  );
}
