import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookmarkPlus,
  Calculator,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Edit3,
  FileUp,
  FlaskConical,
  History,
  Info,
  Plus,
  RefreshCw,
  Scale,
  Trash2,
  UserPen,
  X,
} from 'lucide-react';
import {
  AcademicCourseLevel,
  AcademicCourseRecord,
  AcademicEvidenceType,
  GpaHistorySnapshot,
  GpaScaleSystemId,
  StudentAcademicProfile,
} from '../../types/foundation';
import {
  calculateGpaForSystem,
  computeEthiopianToUsCourseByCourseReference,
  computeModifiedBavarianEstimate,
  EVIDENCE_TYPE_META,
  GPA_GRADING_SYSTEMS,
  parseCourseGrade,
} from '../../engine/gpaEngine';
import { createId } from '../../db/indexedDb';

const SUBJECT_AREAS = [
  'Mathematics',
  'Computer Science',
  'Physics',
  'Chemistry',
  'Biology',
  'English & Literature',
  'Economics & Business',
  'History & Social Studies',
  'Foreign Language',
  'Engineering & Technology',
  'General / Other',
];

const COURSE_LEVELS: AcademicCourseLevel[] = [
  'Regular / Standard',
  'Honors',
  'AP',
  'IB SL',
  'IB HL',
  'A-Level',
  'University / Undergraduate',
  'National Exam Track',
];

const SCALE_ORDER: GpaScaleSystemId[] = [
  'ethiopian_university_4',
  'ethiopian_secondary_100',
  'us_4_unweighted',
  'us_5_weighted',
  'percentage_100',
  'german_1_to_5',
  'ib_7_point',
  'uk_a_level',
];

export function EvidenceTypeInlineLabel({ type }: { type: AcademicEvidenceType }) {
  const meta = EVIDENCE_TYPE_META[type];
  const Icon =
    type === 'officially_verified'
      ? CheckCircle2
      : type === 'uploaded_unverified'
      ? FileUp
      : type === 'practice_assessment'
      ? FlaskConical
      : UserPen;
  return (
    <span className={`inline-flex items-center gap-1 text-[11px] font-medium whitespace-nowrap ${meta.toneClass}`}>
      <Icon className="w-3 h-3 shrink-0" />
      {meta.shortLabel}
    </span>
  );
}

interface Props {
  profile: StudentAcademicProfile;
  onSaveProfile: (next: StudentAcademicProfile) => Promise<void>;
}

export function GpaCalculatorPanel({ profile, onSaveProfile }: Props) {
  const activeSystem: GpaScaleSystemId = profile.gpaScaleSystem ?? 'ethiopian_university_4';
  const courses = profile.courses ?? [];
  const gpaHistory = profile.gpaHistory ?? [];

  const [selectedSystem, setSelectedSystem] = useState<GpaScaleSystemId>(activeSystem);
  const [termFilter, setTermFilter] = useState<string>('ALL');
  const [evidenceFilter, setEvidenceFilter] = useState<AcademicEvidenceType | 'ALL'>('ALL');
  const [showMethodTable, setShowMethodTable] = useState(true);
  const [showEquivalencyExplorer, setShowEquivalencyExplorer] = useState(false);

  // Course editor state (add or edit)
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [termInput, setTermInput] = useState('Year 1 Sem 1');
  const [recordedDateInput, setRecordedDateInput] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [subjectAreaInput, setSubjectAreaInput] = useState('Mathematics');
  const [courseNameInput, setCourseNameInput] = useState('');
  const [academicLevelInput, setAcademicLevelInput] = useState<AcademicCourseLevel>(
    selectedSystem === 'ethiopian_university_4'
      ? 'University / Undergraduate'
      : selectedSystem === 'us_5_weighted'
      ? 'AP'
      : 'Regular / Standard'
  );
  const [gradeInput, setGradeInput] = useState('');
  const [creditsInput, setCreditsInput] = useState('3');
  const [evidenceInput, setEvidenceInput] = useState<AcademicEvidenceType>('self_entered');
  const [docRefInput, setDocRefInput] = useState('');
  const [notesInput, setNotesInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

  // Snapshot saver state
  const [snapshotTermLabel, setSnapshotTermLabel] = useState('');
  const [snapshotNote, setSnapshotNote] = useState('');

  // Opt-in Bavarian formula explorer state
  const [bavNmax, setBavNmax] = useState(
    selectedSystem === 'ethiopian_secondary_100' || selectedSystem === 'percentage_100'
      ? '100'
      : '4.0'
  );
  const [bavNmin, setBavNmin] = useState(
    selectedSystem === 'ethiopian_secondary_100' || selectedSystem === 'percentage_100'
      ? '50'
      : '2.0'
  );

  const scaleDef = GPA_GRADING_SYSTEMS[selectedSystem];

  const calc = useMemo(
    () => calculateGpaForSystem(courses, selectedSystem),
    [courses, selectedSystem]
  );

  const liveGradePreview = useMemo(() => {
    if (!gradeInput.trim()) return null;
    return parseCourseGrade(gradeInput, selectedSystem, academicLevelInput);
  }, [gradeInput, selectedSystem, academicLevelInput]);

  const systemCourses = useMemo(
    () =>
      courses
        .filter((c) => c.gradingSystem === selectedSystem)
        .sort((a, b) => b.recordedDate.localeCompare(a.recordedDate)),
    [courses, selectedSystem]
  );

  const otherSystemCount = courses.length - systemCourses.length;

  const uniqueTerms = useMemo(
    () => Array.from(new Set(systemCourses.map((c) => c.term).filter(Boolean))),
    [systemCourses]
  );

  const filteredCourses = useMemo(
    () =>
      systemCourses.filter((c) => {
        if (termFilter !== 'ALL' && c.term !== termFilter) return false;
        if (evidenceFilter !== 'ALL' && c.evidenceType !== evidenceFilter) return false;
        return true;
      }),
    [systemCourses, termFilter, evidenceFilter]
  );

  const ethToUsRef = useMemo(
    () => computeEthiopianToUsCourseByCourseReference(courses),
    [courses]
  );

  const bavarianEstimate = useMemo(() => {
    if (calc.unweightedGpa === null || scaleDef.lowerIsBetter) return null;
    return computeModifiedBavarianEstimate({
      studentGrade: calc.unweightedGpa,
      maxPossibleGrade: Number(bavNmax),
      minPassingGrade: Number(bavNmin),
    });
  }, [calc.unweightedGpa, scaleDef.lowerIsBetter, bavNmax, bavNmin]);

  const notify = (msg: string) => {
    setFeedbackBanner(msg);
    window.setTimeout(() => setFeedbackBanner(null), 4000);
  };

  const handleSelectSystem = async (sys: GpaScaleSystemId) => {
    setSelectedSystem(sys);
    setTermFilter('ALL');
    setFormError(null);
    if (sys === 'ethiopian_secondary_100' || sys === 'percentage_100') {
      setBavNmax('100');
      setBavNmin('50');
    } else if (sys === 'ethiopian_university_4' || sys === 'us_4_unweighted' || sys === 'us_5_weighted') {
      setBavNmax('4.0');
      setBavNmin('2.0');
    } else if (sys === 'ib_7_point') {
      setBavNmax('7');
      setBavNmin('4');
    }
    if (profile.gpaScaleSystem !== sys) {
      await onSaveProfile({ ...profile, gpaScaleSystem: sys });
    }
  };

  const resetCourseForm = () => {
    setEditingCourseId(null);
    setCourseNameInput('');
    setGradeInput('');
    setCreditsInput(selectedSystem === 'ethiopian_secondary_100' ? '1' : '3');
    setDocRefInput('');
    setNotesInput('');
    setFormError(null);
  };

  const handleStartEditCourse = (c: AcademicCourseRecord) => {
    setEditingCourseId(c.id);
    setSelectedSystem(c.gradingSystem);
    setTermInput(c.term);
    setRecordedDateInput(c.recordedDate || new Date().toISOString().slice(0, 10));
    setSubjectAreaInput(c.subjectArea);
    setCourseNameInput(c.courseName);
    setAcademicLevelInput(c.academicLevel);
    setGradeInput(c.gradeInput);
    setCreditsInput(String(c.credits));
    setEvidenceInput(c.evidenceType);
    setDocRefInput(c.documentRef ?? '');
    setNotesInput(c.notes ?? '');
    setFormError(null);
  };

  const handleSubmitCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!courseNameInput.trim()) {
      setFormError('Enter a course name (e.g., Calculus I, Data Structures).');
      return;
    }
    const creditsNum = Number(creditsInput);
    if (!Number.isFinite(creditsNum) || creditsNum <= 0 || creditsNum > 30) {
      setFormError('Enter valid credits / weight greater than 0.');
      return;
    }
    const parsed = parseCourseGrade(gradeInput, selectedSystem, academicLevelInput);
    if (!parsed.valid) {
      setFormError(parsed.error ?? 'Grade does not match the selected scale.');
      return;
    }

    const now = new Date().toISOString();
    const record: AcademicCourseRecord = {
      id: editingCourseId ?? createId('course'),
      term: termInput.trim() || 'Current Term',
      recordedDate: recordedDateInput || now.slice(0, 10),
      subjectArea: subjectAreaInput,
      courseName: courseNameInput.trim(),
      academicLevel: academicLevelInput,
      gradingSystem: selectedSystem,
      gradeInput: gradeInput.trim(),
      credits: creditsNum,
      evidenceType: evidenceInput,
      documentRef: docRefInput.trim() || undefined,
      notes: notesInput.trim() || undefined,
      updatedAt: now,
    };

    const nextCourses = editingCourseId
      ? courses.map((c) => (c.id === editingCourseId ? record : c))
      : [record, ...courses];

    await onSaveProfile({
      ...profile,
      gpaScaleSystem: selectedSystem,
      courses: nextCourses,
    });
    notify(
      editingCourseId
        ? `Updated "${record.courseName}" in your GPA ledger.`
        : `Added "${record.courseName}" (${record.gradeInput}) to ${scaleDef.shortLabel}.`
    );
    resetCourseForm();
  };

  const handleDeleteCourse = async (courseId: string) => {
    const nextCourses = courses.filter((c) => c.id !== courseId);
    if (editingCourseId === courseId) resetCourseForm();
    await onSaveProfile({ ...profile, courses: nextCourses });
    notify('Course removed from ledger.');
  };

  const handleSaveSnapshot = async () => {
    if (calc.unweightedGpa === null || calc.includedCourses.length === 0) {
      setFormError('Add at least one non-practice course before saving a GPA history snapshot.');
      return;
    }
    const dominantEv: AcademicEvidenceType =
      calc.evidenceBreakdown.officially_verified === calc.includedCourses.length
        ? 'officially_verified'
        : calc.evidenceBreakdown.uploaded_unverified > 0
        ? 'uploaded_unverified'
        : 'self_entered';

    const snapshot: GpaHistorySnapshot = {
      id: createId('gpahist'),
      recordedAt: new Date().toISOString(),
      termLabel:
        snapshotTermLabel.trim() ||
        `${scaleDef.shortLabel} · ${new Date().toISOString().slice(0, 10)}`,
      gradingSystem: selectedSystem,
      nativeScaleLabel: scaleDef.maxDisplay,
      unweightedGpa: Number(calc.unweightedGpa.toFixed(3)),
      weightedGpa:
        calc.weightedGpa !== null ? Number(calc.weightedGpa.toFixed(3)) : null,
      totalCredits: calc.totalCredits,
      courseCount: calc.includedCourses.length,
      methodSummary: calc.formulaText,
      evidenceType: dominantEv,
      note: snapshotNote.trim() || undefined,
    };

    await onSaveProfile({
      ...profile,
      gpaHistory: [snapshot, ...gpaHistory],
    });
    setSnapshotTermLabel('');
    setSnapshotNote('');
    notify(`Saved historical GPA snapshot "${snapshot.termLabel}" (${calc.formattedUnweighted}).`);
  };

  const handleDeleteSnapshot = async (id: string) => {
    await onSaveProfile({
      ...profile,
      gpaHistory: gpaHistory.filter((h) => h.id !== id),
    });
    notify('Removed GPA history snapshot.');
  };

  const handleSyncToProfile = async () => {
    if (calc.unweightedGpa === null) return;
    const allOfficiallyVerified =
      calc.includedCourses.length > 0 &&
      calc.includedCourses.every((item) => item.course.evidenceType === 'officially_verified');
    const anyUploaded = calc.includedCourses.some(
      (item) => item.course.evidenceType === 'uploaded_unverified'
    );
    const syncedValue =
      selectedSystem === 'ethiopian_secondary_100' || selectedSystem === 'percentage_100'
        ? `${calc.unweightedGpa.toFixed(1)}%`
        : calc.unweightedGpa.toFixed(2);
    const syncedScale =
      selectedSystem === 'ethiopian_university_4'
        ? '4.0 (Ethiopian)'
        : selectedSystem === 'ethiopian_secondary_100'
        ? '100% (Ethiopian)'
        : selectedSystem === 'us_5_weighted'
        ? '4.0 UW / 5.0 W'
        : selectedSystem === 'german_1_to_5'
        ? '1.0–5.0 (German)'
        : selectedSystem === 'ib_7_point'
        ? '7.0 (IB)'
        : selectedSystem === 'uk_a_level'
        ? 'A*–E (A-Level)'
        : scaleDef.maxDisplay;

    const nextEvidence: AcademicEvidenceType =
      profile.gpaVerified || allOfficiallyVerified
        ? 'officially_verified'
        : anyUploaded || profile.transcriptFileRef?.trim()
        ? 'uploaded_unverified'
        : 'self_entered';

    await onSaveProfile({
      ...profile,
      reportedGpa: syncedValue,
      gpaScale: syncedScale,
      gpaScaleSystem: selectedSystem,
      gpaEvidenceType: nextEvidence,
    });
    notify(
      `Synced ${syncedValue} / ${syncedScale} to your Academic Profile & University Requirement Checks.`
    );
  };

  return (
    <div className="space-y-6">
      {feedbackBanner && (
        <div
          role="status"
          className="world-panel px-4 py-3 text-xs flex items-center justify-between gap-3 border-[var(--accent-sage)]/40"
        >
          <span className="inline-flex items-center gap-2 text-[var(--accent-sage)] font-medium">
            <Check className="w-3.5 h-3.5 shrink-0" />
            {feedbackBanner}
          </span>
          <button
            type="button"
            onClick={() => setFeedbackBanner(null)}
            className="world-text-soft hover:world-text cursor-pointer"
            aria-label="Dismiss notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Scale Selector & Summary Strip */}
      <section className="world-panel p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-serif-display text-xl font-semibold world-text">
              Multi-System GPA Calculator &amp; Course Ledger
            </h2>
            <p className="text-xs world-text-muted max-w-2xl leading-relaxed">
              Enter courses on your native grading system. Practice assessment entries are tracked separately and never mixed into official or transcript GPA calculations.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleSyncToProfile}
              disabled={calc.unweightedGpa === null}
              className="world-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-xl whitespace-nowrap shrink-0 disabled:opacity-45 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Sync GPA to Profile &amp; University Checks
            </button>
          </div>
        </div>

        {/* Grading System Selector Buttons */}
        <div
          className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-[var(--world-surface-soft)] border border-[var(--world-border)]"
          role="group"
          aria-label="Select grading scale system"
        >
          {SCALE_ORDER.map((sysId) => {
            const def = GPA_GRADING_SYSTEMS[sysId];
            const count = courses.filter((c) => c.gradingSystem === sysId).length;
            const active = selectedSystem === sysId;
            return (
              <button
                key={sysId}
                type="button"
                onClick={() => handleSelectSystem(sysId)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[var(--world-surface)] world-text shadow-xs border border-[var(--world-border-strong)]'
                    : 'world-text-muted hover:world-text'
                }`}
              >
                {def.shortLabel}
                {count > 0 && (
                  <span className="ml-1.5 font-mono tabular-nums text-[11px] world-text-soft">
                    ({count})
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Live KPI Output Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="world-inset p-4">
            <div className="text-[11px] world-text-muted">
              {scaleDef.supportsWeighting ? 'Unweighted GPA' : 'Calculated Native GPA'}
            </div>
            <div className="mt-1.5 text-2xl font-mono font-semibold tabular-nums world-text">
              {calc.formattedUnweighted}
            </div>
            <div className="mt-1 text-[11px] world-text-soft">
              Scale max: {scaleDef.maxDisplay}
              {scaleDef.lowerIsBetter ? ' · lower is stronger' : ''}
            </div>
          </div>

          <div className="world-inset p-4">
            <div className="text-[11px] world-text-muted">
              {scaleDef.supportsWeighting
                ? 'Weighted GPA (5.0 max)'
                : selectedSystem === 'uk_a_level'
                ? 'UCAS Tariff Points'
                : selectedSystem === 'ib_7_point'
                ? 'Total IB Subject Points'
                : 'Profile Synced GPA'}
            </div>
            <div className="mt-1.5 text-2xl font-mono font-semibold tabular-nums text-[var(--accent-primary)]">
              {scaleDef.supportsWeighting
                ? calc.formattedWeighted ?? '—'
                : selectedSystem === 'uk_a_level'
                ? `${calc.ucasTotal ?? 0}`
                : selectedSystem === 'ib_7_point'
                ? `${calc.ibPointsTotal ?? 0}`
                : profile.reportedGpa.trim() || 'Not set'}
            </div>
            <div className="mt-1 text-[11px] world-text-soft">
              {scaleDef.supportsWeighting
                ? 'Honors +0.5 · AP/IB HL/Univ +1.0'
                : selectedSystem === 'uk_a_level'
                ? 'A*=56 · A=48 · B=40 · C=32'
                : selectedSystem === 'ib_7_point'
                ? 'Before TOK/EE (up to +3)'
                : `Current scale: ${profile.gpaScale || 'Not set'}`}
            </div>
          </div>

          <div className="world-inset p-4">
            <div className="text-[11px] world-text-muted">Total Credits / Weight</div>
            <div className="mt-1.5 text-2xl font-mono font-semibold tabular-nums world-text">
              {calc.totalCredits > 0
                ? calc.totalCredits.toFixed(calc.totalCredits % 1 === 0 ? 0 : 1)
                : '0'}
            </div>
            <div className="mt-1 text-[11px] world-text-soft font-mono tabular-nums">
              {calc.includedCourses.length} graded course
              {calc.includedCourses.length === 1 ? '' : 's'} included
              {otherSystemCount > 0 ? ` · ${otherSystemCount} in other scales` : ''}
            </div>
          </div>

          <div className="world-inset p-4">
            <div className="text-[11px] world-text-muted">Evidence Separation</div>
            <div className="mt-1.5 text-sm font-mono tabular-nums world-text space-y-0.5">
              <div>
                Verified: {calc.evidenceBreakdown.officially_verified} · Uploaded:{' '}
                {calc.evidenceBreakdown.uploaded_unverified}
              </div>
              <div className="text-xs world-text-muted">
                Self-entered: {calc.evidenceBreakdown.self_entered} · Practice excl.:{' '}
                {calc.excludedPracticeCount}
              </div>
            </div>
          </div>
        </div>

        {/* Transparent Calculation Method & Ethiopian Conversion Guardrail */}
        <div className="pt-3 border-t border-[var(--world-border)] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-medium world-text inline-flex items-center gap-1.5">
              <Calculator className="w-3.5 h-3.5 text-[var(--accent-secondary)]" />
              Method: {scaleDef.name}
              <span className="world-text-soft font-normal">· {scaleDef.regionHint}</span>
            </div>
            <button
              type="button"
              onClick={() => setShowMethodTable((v) => !v)}
              className="text-xs world-text-muted hover:world-text inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              {showMethodTable ? 'Hide Formula & Grade Table' : 'Show Formula & Grade Table'}
              {showMethodTable ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          {showMethodTable && (
            <div className="space-y-3 text-xs">
              <div className="world-inset p-3.5 space-y-1.5">
                <div className="font-mono text-[11px] world-text">{calc.formulaText}</div>
                <p className="world-text-muted leading-relaxed">{scaleDef.methodExplanation}</p>
                <p className="text-[11px] text-[var(--accent-earth)] flex items-start gap-1.5 pt-1">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{scaleDef.conversionGuardrail}</span>
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                {scaleDef.gradeTable.map((row) => (
                  <div
                    key={row.label}
                    className="px-2.5 py-2 rounded-lg border border-[var(--world-border)] bg-[var(--world-surface-soft)]"
                  >
                    <div className="font-medium world-text text-[11px]">{row.label}</div>
                    <div className="font-mono tabular-nums text-[11px] text-[var(--accent-primary)]">
                      {row.points}
                    </div>
                    {row.note && (
                      <div className="text-[10px] world-text-soft">{row.note}</div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Main Split: Add/Edit Course Form + Course Ledger */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Add or Edit Course */}
        <section className="lg:col-span-5 world-panel p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-serif-display text-base font-semibold world-text">
                {editingCourseId ? 'Edit Course Entry' : 'Add Course to GPA Ledger'}
              </h3>
              <p className="text-xs world-text-muted mt-0.5">
                Active scale: {scaleDef.shortLabel}
              </p>
            </div>
            {editingCourseId && (
              <button
                type="button"
                onClick={resetCourseForm}
                className="world-btn-soft px-2.5 py-1 text-[11px] rounded-lg whitespace-nowrap cursor-pointer"
              >
                Cancel Edit
              </button>
            )}
          </div>

          {formError && (
            <div className="p-3 rounded-xl border border-[var(--accent-primary)]/40 bg-[var(--accent-primary-soft)] text-xs text-[var(--accent-primary)]">
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmitCourse} className="space-y-3.5 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block world-text-muted mb-1">Course Name</label>
                <input
                  type="text"
                  value={courseNameInput}
                  onChange={(e) => setCourseNameInput(e.target.value)}
                  placeholder="e.g., Calculus I, Data Structures"
                  className="world-input w-full px-3 py-2"
                />
              </div>
              <div>
                <label className="block world-text-muted mb-1">Subject Area</label>
                <select
                  value={subjectAreaInput}
                  onChange={(e) => setSubjectAreaInput(e.target.value)}
                  className="world-input w-full px-3 py-2"
                >
                  {SUBJECT_AREAS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block world-text-muted mb-1">Academic Term / Year</label>
                <input
                  type="text"
                  value={termInput}
                  onChange={(e) => setTermInput(e.target.value)}
                  placeholder="e.g., Year 1 Sem 1 / Grade 12"
                  className="world-input w-full px-3 py-2"
                />
              </div>
              <div>
                <label className="block world-text-muted mb-1">Recorded Date</label>
                <input
                  type="date"
                  value={recordedDateInput}
                  onChange={(e) => setRecordedDateInput(e.target.value)}
                  className="world-input w-full px-3 py-2 font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block world-text-muted mb-1">Grade ({scaleDef.shortLabel})</label>
                <input
                  type="text"
                  value={gradeInput}
                  onChange={(e) => setGradeInput(e.target.value)}
                  placeholder={scaleDef.gradePlaceholder}
                  className="world-input w-full px-3 py-2 font-mono"
                />
              </div>
              <div>
                <label className="block world-text-muted mb-1">Credits / Weight</label>
                <input
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="30"
                  value={creditsInput}
                  onChange={(e) => setCreditsInput(e.target.value)}
                  className="world-input w-full px-3 py-2 font-mono"
                />
              </div>
              <div>
                <label className="block world-text-muted mb-1">Course Level</label>
                <select
                  value={academicLevelInput}
                  onChange={(e) =>
                    setAcademicLevelInput(e.target.value as AcademicCourseLevel)
                  }
                  className="world-input w-full px-2.5 py-2"
                >
                  {COURSE_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {liveGradePreview && (
              <div
                className={`text-[11px] px-3 py-2 rounded-lg border ${
                  liveGradePreview.valid
                    ? 'border-[var(--world-border)] bg-[var(--world-surface-soft)] world-text-muted'
                    : 'border-[var(--accent-primary)]/40 text-[var(--accent-primary)]'
                }`}
              >
                {liveGradePreview.valid
                  ? `Interpreted as: ${liveGradePreview.explanation}`
                  : liveGradePreview.error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block world-text-muted mb-1">Evidence Type</label>
                <select
                  value={evidenceInput}
                  onChange={(e) =>
                    setEvidenceInput(e.target.value as AcademicEvidenceType)
                  }
                  className="world-input w-full px-2.5 py-2"
                >
                  <option value="self_entered">Self-Entered Information</option>
                  <option value="uploaded_unverified">Uploaded Document (Unverified)</option>
                  <option value="officially_verified">Officially Verified Transcript</option>
                  <option value="practice_assessment">
                    Practice Assessment (Excluded from Official GPA)
                  </option>
                </select>
              </div>
              <div>
                <label className="block world-text-muted mb-1">
                  Supporting Document Ref (Optional)
                </label>
                <input
                  type="text"
                  value={docRefInput}
                  onChange={(e) => setDocRefInput(e.target.value)}
                  placeholder="e.g., AAU-Sem1-GradeReport.pdf"
                  className="world-input w-full px-3 py-2"
                />
              </div>
            </div>

            <div>
              <label className="block world-text-muted mb-1">Notes (Optional)</label>
              <input
                type="text"
                value={notesInput}
                onChange={(e) => setNotesInput(e.target.value)}
                placeholder="Instructor, exam context, or grade correction note"
                className="world-input w-full px-3 py-2"
              />
            </div>

            <button
              type="submit"
              className="w-full world-btn-primary inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-medium rounded-xl whitespace-nowrap cursor-pointer"
            >
              {editingCourseId ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  Save Course Correction
                </>
              ) : (
                <>
                  <Plus className="w-3.5 h-3.5" />
                  Add Course to Ledger
                </>
              )}
            </button>
          </form>
        </section>

        {/* Right: Course Table & Term Breakdown */}
        <section className="lg:col-span-7 world-panel p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-serif-display text-base font-semibold world-text">
                Recorded Courses · {scaleDef.shortLabel}
              </h3>
              <p className="text-xs world-text-muted mt-0.5">
                Click Edit on any row to correct grades, credits, or verification status.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {uniqueTerms.length > 0 && (
                <select
                  value={termFilter}
                  onChange={(e) => setTermFilter(e.target.value)}
                  className="world-input px-2.5 py-1.5 text-xs"
                  aria-label="Filter courses by term"
                >
                  <option value="ALL">All Terms</option>
                  {uniqueTerms.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              )}
              <select
                value={evidenceFilter}
                onChange={(e) =>
                  setEvidenceFilter(e.target.value as AcademicEvidenceType | 'ALL')
                }
                className="world-input px-2.5 py-1.5 text-xs"
                aria-label="Filter courses by evidence type"
              >
                <option value="ALL">All Evidence Types</option>
                <option value="officially_verified">Officially Verified</option>
                <option value="uploaded_unverified">Uploaded (Unverified)</option>
                <option value="self_entered">Self-Entered</option>
                <option value="practice_assessment">Practice Only</option>
              </select>
            </div>
          </div>

          {filteredCourses.length === 0 ? (
            <div className="world-inset p-8 text-center space-y-2">
              <div className="text-sm font-medium world-text">
                No courses recorded in {scaleDef.shortLabel} yet
              </div>
              <p className="text-xs world-text-muted max-w-md mx-auto">
                Add your actual subjects, grades, credits, and course levels on the left to compute transparent term and cumulative GPAs.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[var(--world-border)] world-text-muted">
                    <th className="py-2 pr-3 font-medium">Course &amp; Subject</th>
                    <th className="py-2 px-2 font-medium">Term</th>
                    <th className="py-2 px-2 font-medium text-right">Grade</th>
                    <th className="py-2 px-2 font-medium text-right">Credits</th>
                    <th className="py-2 px-2 font-medium">Evidence</th>
                    <th className="py-2 pl-2 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--world-border)]">
                  {filteredCourses.map((c) => {
                    const parsed = parseCourseGrade(
                      c.gradeInput,
                      c.gradingSystem,
                      c.academicLevel
                    );
                    return (
                      <tr
                        key={c.id}
                        className="hover:bg-[var(--world-surface-soft)] transition-colors"
                      >
                        <td className="py-2.5 pr-3">
                          <div className="font-medium world-text">{c.courseName}</div>
                          <div className="text-[11px] world-text-soft">
                            {c.subjectArea} · {c.academicLevel}
                            {c.documentRef ? ` · ${c.documentRef}` : ''}
                          </div>
                        </td>
                        <td className="py-2.5 px-2 whitespace-nowrap world-text-muted">
                          <div>{c.term}</div>
                          <div className="text-[10px] font-mono tabular-nums world-text-soft">
                            {c.recordedDate}
                          </div>
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                          <div className="font-semibold world-text">{c.gradeInput}</div>
                          {parsed.valid && parsed.unweightedPoints !== null && (
                            <div className="text-[10px] world-text-soft">
                              {parsed.weightedPoints !== null
                                ? `${parsed.unweightedPoints.toFixed(2)} UW / ${parsed.weightedPoints.toFixed(2)} W`
                                : `${parsed.unweightedPoints.toFixed(
                                    selectedSystem === 'ethiopian_secondary_100' ||
                                      selectedSystem === 'percentage_100'
                                      ? 1
                                      : 2
                                  )} pts`}
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono tabular-nums world-text">
                          {c.credits}
                        </td>
                        <td className="py-2.5 px-2">
                          <EvidenceTypeInlineLabel type={c.evidenceType} />
                        </td>
                        <td className="py-2.5 pl-2 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleStartEditCourse(c)}
                            className="p-1.5 rounded-lg world-text-muted hover:world-text hover:bg-[var(--world-surface)] cursor-pointer"
                            title="Edit course"
                            aria-label={`Edit ${c.courseName}`}
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteCourse(c.id)}
                            className="p-1.5 rounded-lg world-text-muted hover:text-[var(--accent-primary)] hover:bg-[var(--world-surface)] cursor-pointer"
                            title="Delete course"
                            aria-label={`Delete ${c.courseName}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Term-by-Term Breakdown */}
          {calc.termBreakdown.length > 0 && (
            <div className="pt-4 border-t border-[var(--world-border)] space-y-2.5">
              <div className="text-xs font-medium world-text">Term-by-Term Summary</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {calc.termBreakdown.map((t) => (
                  <div
                    key={t.term}
                    className="world-inset p-3 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-medium world-text truncate">{t.term}</div>
                      <div className="text-[11px] world-text-soft font-mono tabular-nums">
                        {t.courseCount} courses · {t.credits} credits
                      </div>
                    </div>
                    <div className="text-right font-mono tabular-nums shrink-0">
                      <div className="text-sm font-semibold world-text">
                        {t.formattedUnweighted}
                      </div>
                      {t.weightedGpa !== null && (
                        <div className="text-[10px] text-[var(--accent-primary)]">
                          W: {t.weightedGpa.toFixed(2)}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Historical GPA Snapshots + Optional Transparent Conversion Explorer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Historical GPA Results */}
        <section className="lg:col-span-7 world-panel p-6 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-serif-display text-base font-semibold world-text inline-flex items-center gap-2">
                <History className="w-4 h-4 text-[var(--accent-secondary)]" />
                Preserved GPA History
              </h3>
              <p className="text-xs world-text-muted mt-0.5">
                Save snapshots after each semester or grade update to track your verified academic trajectory over time.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 text-xs">
            <input
              type="text"
              value={snapshotTermLabel}
              onChange={(e) => setSnapshotTermLabel(e.target.value)}
              placeholder="Snapshot label (e.g., Year 1 Sem 1 Final)"
              className="world-input sm:col-span-5 px-3 py-2"
            />
            <input
              type="text"
              value={snapshotNote}
              onChange={(e) => setSnapshotNote(e.target.value)}
              placeholder="Optional note (e.g., Registrar printout)"
              className="world-input sm:col-span-4 px-3 py-2"
            />
            <button
              type="button"
              onClick={handleSaveSnapshot}
              disabled={calc.unweightedGpa === null}
              className="sm:col-span-3 world-btn-soft inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl font-medium whitespace-nowrap disabled:opacity-45 cursor-pointer"
            >
              <BookmarkPlus className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              Save Snapshot
            </button>
          </div>

          {gpaHistory.length === 0 ? (
            <div className="world-inset p-5 text-xs world-text-muted">
              No historical GPA snapshots saved yet. Calculate your GPA above and click <strong className="world-text">Save Snapshot</strong> to preserve term milestones for your Academic Assessment timeline graph.
            </div>
          ) : (
            <div className="divide-y divide-[var(--world-border)]">
              {gpaHistory.map((snap) => {
                const sysDef = GPA_GRADING_SYSTEMS[snap.gradingSystem];
                const isPct =
                  snap.gradingSystem === 'ethiopian_secondary_100' ||
                  snap.gradingSystem === 'percentage_100';
                return (
                  <div
                    key={snap.id}
                    className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="font-medium world-text">
                        {snap.termLabel}{' '}
                        <span className="font-normal world-text-soft">
                          · {sysDef.shortLabel} · {snap.recordedAt.slice(0, 10)}
                        </span>
                      </div>
                      <div className="text-[11px] world-text-muted font-mono tabular-nums">
                        {snap.courseCount} courses · {snap.totalCredits} credits
                        {snap.note ? ` · ${snap.note}` : ''}
                      </div>
                      <EvidenceTypeInlineLabel type={snap.evidenceType} />
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right font-mono tabular-nums">
                        <div className="text-base font-semibold world-text">
                          {isPct
                            ? `${snap.unweightedGpa.toFixed(1)}%`
                            : snap.unweightedGpa.toFixed(2)}{' '}
                          <span className="text-[11px] font-normal world-text-soft">
                            / {snap.nativeScaleLabel}
                          </span>
                        </div>
                        {snap.weightedGpa !== null && snap.weightedGpa !== undefined && (
                          <div className="text-[11px] text-[var(--accent-primary)]">
                            Weighted: {snap.weightedGpa.toFixed(2)}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteSnapshot(snap.id)}
                        className="p-1.5 rounded-lg world-text-muted hover:text-[var(--accent-primary)] cursor-pointer"
                        aria-label={`Delete snapshot ${snap.termLabel}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Opt-In Transparent Foreign Equivalency Reference (NEVER Automatic) */}
        <section className="lg:col-span-5 world-panel p-6 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-serif-display text-base font-semibold world-text inline-flex items-center gap-2">
                <Scale className="w-4 h-4 text-[var(--accent-earth)]" />
                International Equivalency Reference
              </h3>
              <p className="text-xs world-text-muted mt-0.5">
                Off by default. Ethiopian and international grades are never auto-converted without an explicit, disclosed formula.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowEquivalencyExplorer((v) => !v)}
              className="world-btn-soft px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              {showEquivalencyExplorer ? 'Close' : 'Inspect Methods'}
            </button>
          </div>

          {!showEquivalencyExplorer ? (
            <div className="world-inset p-4 text-xs world-text-muted space-y-1.5 leading-relaxed">
              <div className="font-medium world-text inline-flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-[var(--accent-sky)]" />
                No automatic conversion active
              </div>
              <p>
                Your profile keeps grades in their native scale ({scaleDef.name}). Open <strong className="world-text">Inspect Methods</strong> only if you want to check a disclosed reference formula such as the German Modified Bavarian Formula or a course-by-course US letter-point comparison.
              </p>
            </div>
          ) : (
            <div className="space-y-4 text-xs">
              {/* 1. German Modified Bavarian Formula */}
              <div className="world-inset p-4 space-y-2.5">
                <div className="font-medium world-text">
                  1. Modified Bavarian Formula (Germany / uni-assist reference)
                </div>
                <p className="text-[11px] world-text-muted leading-relaxed">
                  Formula: <span className="font-mono">1 + 3 × (Nmax − Nd) ÷ (Nmax − Nmin)</span>. Enter the exact maximum grade (Nmax) and minimum passing grade (Nmin) published by your school or university.
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] world-text-muted mb-1">Nmax (Best Grade)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={bavNmax}
                      onChange={(e) => setBavNmax(e.target.value)}
                      className="world-input w-full px-2.5 py-1.5 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] world-text-muted mb-1">Nmin (Min Pass)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={bavNmin}
                      onChange={(e) => setBavNmin(e.target.value)}
                      className="world-input w-full px-2.5 py-1.5 font-mono"
                    />
                  </div>
                </div>
                {scaleDef.lowerIsBetter ? (
                  <div className="text-[11px] world-text-soft">
                    Current scale is already the German 1.0–5.0 scale.
                  </div>
                ) : bavarianEstimate?.valid ? (
                  <div className="pt-2 border-t border-[var(--world-border)] space-y-1">
                    <div className="font-mono font-semibold text-sm tabular-nums text-[var(--accent-primary)]">
                      Unofficial German Equivalent: {bavarianEstimate.germanGrade.toFixed(2)}
                    </div>
                    <div className="font-mono text-[10px] world-text-soft">
                      {bavarianEstimate.formulaDisplay}
                    </div>
                  </div>
                ) : (
                  <div className="text-[11px] world-text-soft">
                    {bavarianEstimate?.error ??
                      'Add graded courses above to compute a Bavarian reference estimate.'}
                  </div>
                )}
              </div>

              {/* 2. Ethiopian University 4.0 -> US 4.0 Course-by-Course Reference */}
              <div className="world-inset p-4 space-y-2">
                <div className="font-medium world-text">
                  2. Ethiopian 4.0 vs US 4.0 Course-by-Course Reference
                </div>
                {ethToUsRef.valid &&
                ethToUsRef.ethiopianGpa !== null &&
                ethToUsRef.usCourseRecalcGpa !== null ? (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between font-mono tabular-nums">
                      <span className="world-text-muted">Native Ethiopian GPA:</span>
                      <span className="font-semibold world-text">
                        {ethToUsRef.ethiopianGpa.toFixed(2)} / 4.00
                      </span>
                    </div>
                    <div className="flex items-center justify-between font-mono tabular-nums">
                      <span className="world-text-muted">US Letter-Point Reference:</span>
                      <span className="font-semibold text-[var(--accent-secondary)]">
                        {ethToUsRef.usCourseRecalcGpa.toFixed(2)} / 4.00
                      </span>
                    </div>
                    <p className="text-[11px] world-text-soft leading-relaxed pt-1">
                      {ethToUsRef.explanation}
                    </p>
                  </div>
                ) : (
                  <p className="text-[11px] world-text-muted leading-relaxed">
                    {ethToUsRef.explanation} For Ethiopian Secondary Percentage (0–100%), linear division (such as % ÷ 25) is intentionally disabled because it is academically invalid; report your native percentage alongside official WES/ECE or university-specific evaluation when requested.
                  </p>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
