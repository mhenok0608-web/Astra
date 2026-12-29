import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BookMarked,
  CheckCircle2,
  ClipboardList,
  Clock,
  ExternalLink,
  FileCheck2,
  FileUp,
  HelpCircle,
  MinusCircle,
  Plus,
  Radar,
  Scale,
  ShieldCheck,
  Sparkles,
  UserCircle2,
  X,
  XCircle,
} from 'lucide-react';
import {
  ActivityRecord,
  ChanceMeActionTarget,
  EssayEntry,
  ExtracurricularRecord,
  OpportunityRecord,
  RequirementEvaluationStatus,
  SavedUniversityEntry,
  SavedUniversityReadinessReport,
  StudentAcademicProfile,
  UniversityPersonalAssessment,
  UniversityProfile,
  UniversityRequirementCheckItem,
  UniversityResearchNote,
  UniversityScholarship,
} from '../../types/foundation';
import { evaluateUniversityPersonalAssessment } from '../../engine/evidenceEngine';
import { ChanceMeReportWorkflow } from './ChanceMeReportWorkflow';

interface Props {
  universities: UniversityProfile[];
  selectedUniversity: UniversityProfile;
  savedUniversities: SavedUniversityEntry[];
  savedReports: SavedUniversityReadinessReport[];
  assessment: UniversityPersonalAssessment;
  studentProfile: StudentAcademicProfile;
  activities: ActivityRecord[];
  essays: EssayEntry[];
  extracurriculars: ExtracurricularRecord[];
  universityNotes: UniversityResearchNote[];
  opportunities: OpportunityRecord[];
  onSelectUniversity: (uniId: string) => void;
  onSaveProfile: (profile: StudentAcademicProfile) => Promise<void>;
  onSaveReport: (report: SavedUniversityReadinessReport) => Promise<SavedUniversityReadinessReport>;
  onDeleteReport: (reportId: string) => Promise<void>;
  onTriggerChanceMeAction: (target: ChanceMeActionTarget, uni: UniversityProfile) => void;
  onOpenFullProfile: () => void;
  onOpenOpportunityRadar: () => void;
  onSaveScholarshipToRadar: (sch: UniversityScholarship, uni: UniversityProfile) => Promise<void>;
  onOpenRequirementAction: (
    item: UniversityRequirementCheckItem,
    uni: UniversityProfile
  ) => void;
  onSaveAssessmentToJournal: (
    uni: UniversityProfile,
    assessment: UniversityPersonalAssessment
  ) => Promise<void>;
  onSaveRecommendationNote: (
    uni: UniversityProfile,
    assessment: UniversityPersonalAssessment,
    comparedUnis: UniversityProfile[]
  ) => Promise<void>;
  onAskAstraAboutUniversity: (
    uni: UniversityProfile,
    focusedReq?: string,
    focusedReqKey?: string
  ) => void;
}

function StatusGlyph({ status }: { status: RequirementEvaluationStatus }) {
  switch (status) {
    case 'Satisfied with verified evidence':
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent-sage)] whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          Satisfied with verified evidence
        </span>
      );
    case 'Recorded but not verified':
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent-sky)] whitespace-nowrap">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
          Recorded but not verified
        </span>
      );
    case 'In progress':
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent-earth)] whitespace-nowrap">
          <Clock className="w-3.5 h-3.5 shrink-0" />
          In progress
        </span>
      );
    case 'Missing':
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent-primary)] whitespace-nowrap">
          <XCircle className="w-3.5 h-3.5 shrink-0" />
          Missing
        </span>
      );
    case 'Not required':
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-medium world-text-soft whitespace-nowrap">
          <MinusCircle className="w-3.5 h-3.5 shrink-0" />
          Not required
        </span>
      );
    case 'Needs further review':
    default:
      return (
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--accent-secondary)] whitespace-nowrap">
          <HelpCircle className="w-3.5 h-3.5 shrink-0" />
          Needs further review
        </span>
      );
  }
}

export function UniversityLevel3Assessment({
  universities,
  selectedUniversity,
  savedUniversities,
  savedReports,
  assessment,
  studentProfile,
  activities,
  essays,
  extracurriculars,
  universityNotes,
  opportunities,
  onSelectUniversity,
  onSaveProfile,
  onSaveReport,
  onDeleteReport,
  onTriggerChanceMeAction,
  onOpenFullProfile,
  onOpenOpportunityRadar,
  onSaveScholarshipToRadar,
  onOpenRequirementAction,
  onSaveAssessmentToJournal,
  onSaveRecommendationNote,
  onAskAstraAboutUniversity,
}: Props) {
  const [level3Mode, setLevel3Mode] = useState<'chance_me_studio' | 'live_checklist'>(
    'chance_me_studio'
  );
  const [showQuickProfileInline, setShowQuickProfileInline] = useState(false);
  const [profileForm, setProfileForm] = useState<StudentAcademicProfile>(studentProfile);
  const [profileSavedMsg, setProfileSavedMsg] = useState<string | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [comparePickerId, setComparePickerId] = useState<string>('');
  const [showComparePanel, setShowComparePanel] = useState(false);
  const transcriptInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setProfileForm(studentProfile);
  }, [studentProfile]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const syncedEvidenceType = profileForm.gpaVerified
      ? 'officially_verified'
      : profileForm.transcriptFileRef?.trim()
      ? 'uploaded_unverified'
      : profileForm.gpaEvidenceType === 'practice_assessment'
      ? 'self_entered'
      : profileForm.gpaEvidenceType ?? 'self_entered';
    await onSaveProfile({
      ...studentProfile,
      ...profileForm,
      gpaEvidenceType: syncedEvidenceType,
    });
    setProfileSavedMsg(
      'Academic Profile saved to IndexedDB. Level 3 Assessment & Level 1 Research-Fit updated automatically.'
    );
    window.setTimeout(() => setProfileSavedMsg(null), 3500);
  };

  // Multi-university comparison rows (selected university + up to 2 added peers)
  const comparisonEntries = useMemo(() => {
    const ids = [
      selectedUniversity.id,
      ...compareIds.filter((id) => id !== selectedUniversity.id),
    ].slice(0, 3);
    return ids
      .map((id) => universities.find((u) => u.id === id))
      .filter((u): u is UniversityProfile => Boolean(u))
      .map((uni) => ({
        uni,
        evalResult: evaluateUniversityPersonalAssessment({
          university: uni,
          profile: studentProfile,
          activities,
          essays,
          extracurriculars,
          notes: universityNotes,
          opportunities,
        }),
      }));
  }, [
    selectedUniversity.id,
    compareIds,
    universities,
    studentProfile,
    activities,
    essays,
    extracurriculars,
    universityNotes,
    opportunities,
  ]);

  const readinessPct =
    assessment.readinessApplicableCount > 0
      ? Math.round(
          (assessment.readinessCompletedCount / assessment.readinessApplicableCount) * 100
        )
      : 0;

  const nonPracticeCoursesCount = (studentProfile.courses ?? []).filter(
    (c) => c.evidenceType !== 'practice_assessment'
  ).length;
  const awardsCount = (studentProfile.academicAwards ?? []).length;

  const quickProfileSection = (
    <section
      className={`${
        level3Mode === 'chance_me_studio' ? 'xl:col-span-4' : 'lg:col-span-4'
      } world-panel p-6 space-y-4`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="font-serif-display text-lg font-semibold world-text">
            My Academic Record Profile
          </h2>
          <p className="text-xs world-text-muted mt-0.5">
            Leave unknown fields blank. Self-entered records, practice results, uploaded files, and officially verified documents stay strictly separated.
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenFullProfile}
            className="world-btn-soft inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap"
          >
            <UserCircle2 className="w-3.5 h-3.5" />
            Full Profile
          </button>
          {level3Mode === 'chance_me_studio' && (
            <button
              type="button"
              onClick={() => setShowQuickProfileInline(false)}
              className="world-btn-soft p-1.5 rounded-lg"
              aria-label="Close quick-edit profile panel"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

        {/* Synced Structured Profile Overview Strip */}
        <div className="world-inset p-3 text-[11px] space-y-1">
          <div className="flex items-center justify-between gap-2 world-text">
            <span className="font-medium truncate">
              {studentProfile.countryOfStudy?.trim() || studentProfile.nationality || 'Country not set'}
              {studentProfile.educationalSystem?.trim()
                ? ` · ${studentProfile.educationalSystem.trim()}`
                : ''}
            </span>
            <span className="font-mono tabular-nums world-text-soft shrink-0">
              {nonPracticeCoursesCount} course{nonPracticeCoursesCount === 1 ? '' : 's'}
            </span>
          </div>
          <div className="world-text-muted flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span>{studentProfile.currentAcademicStatus || 'Status not set'}</span>
            {studentProfile.currentInstitution?.trim() && (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate">{studentProfile.currentInstitution.trim()}</span>
              </>
            )}
            {awardsCount > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {awardsCount} award{awardsCount === 1 ? '' : 's'}
                </span>
              </>
            )}
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-3 text-xs">
          {/* GPA & Curriculum */}
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block world-text-muted mb-1">Reported GPA</label>
              <input
                type="text"
                value={profileForm.reportedGpa}
                onChange={(e) => setProfileForm({ ...profileForm, reportedGpa: e.target.value })}
                placeholder="3.92 / 96%"
                className="world-input w-full px-2.5 py-2 font-mono"
              />
            </div>
            <div>
              <label className="block world-text-muted mb-1">Scale</label>
              <input
                type="text"
                value={profileForm.gpaScale}
                onChange={(e) => setProfileForm({ ...profileForm, gpaScale: e.target.value })}
                placeholder="4.0 / 100%"
                className="world-input w-full px-2.5 py-2 font-mono"
              />
            </div>
            <div>
              <label className="block world-text-muted mb-1">Curriculum</label>
              <input
                type="text"
                value={profileForm.curriculumType}
                onChange={(e) => setProfileForm({ ...profileForm, curriculumType: e.target.value })}
                placeholder="IB / A-Level"
                className="world-input w-full px-2.5 py-2"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label className="block world-text-muted">
                Transcript Document (Uploaded ≠ Official Verified)
              </label>
              <button
                type="button"
                onClick={() => transcriptInputRef.current?.click()}
                className="world-btn-soft inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap"
              >
                <FileUp className="w-3 h-3 text-[var(--accent-primary)]" />
                Attach File
              </button>
              <input
                ref={transcriptInputRef}
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const today = new Date().toISOString().slice(0, 10);
                  setProfileForm((prev) => ({
                    ...prev,
                    transcriptFileRef: `${file.name} (Uploaded ${today})`,
                    // Uploading a document NEVER automatically marks an official transcript as verified
                    gpaVerified: false,
                  }));
                }}
              />
            </div>
            <input
              type="text"
              value={profileForm.transcriptFileRef ?? ''}
              onChange={(e) =>
                setProfileForm({ ...profileForm, transcriptFileRef: e.target.value })
              }
              placeholder="e.g., Grade11-Transcript-2026.pdf"
              className="world-input w-full px-2.5 py-1.5"
            />
          </div>

          <label className="flex items-center gap-2 world-text cursor-pointer">
            <input
              type="checkbox"
              checked={profileForm.gpaVerified}
              onChange={(e) => setProfileForm({ ...profileForm, gpaVerified: e.target.checked })}
            />
            Official school transcript verified (separate from local upload)
          </label>

          {/* Standardized Tests: SAT & ACT */}
          <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-[var(--world-border)]">
            <div className="space-y-1">
              <label className="block world-text-muted">SAT (400–1600)</label>
              <input
                type="number"
                min={400}
                max={1600}
                value={profileForm.satScore ?? ''}
                onChange={(e) =>
                  setProfileForm({
                    ...profileForm,
                    satScore: e.target.value ? Number(e.target.value) : null,
                  })
                }
                placeholder="None"
                className="world-input w-full px-2.5 py-2 font-mono"
              />
              <label className="flex items-center gap-1.5 text-[11px] world-text-muted cursor-pointer">
                <input
                  type="checkbox"
                  checked={profileForm.satVerified}
                  onChange={(e) => setProfileForm({ ...profileForm, satVerified: e.target.checked })}
                />
                Official SAT verified
              </label>
            </div>
            <div className="space-y-1">
              <label className="block world-text-muted">ACT (1–36)</label>
              <input
                type="number"
                min={1}
                max={36}
                value={profileForm.actScore ?? ''}
                onChange={(e) =>
                  setProfileForm({
                    ...profileForm,
                    actScore: e.target.value ? Number(e.target.value) : null,
                  })
                }
                placeholder="None"
                className="world-input w-full px-2.5 py-2 font-mono"
              />
              <label className="flex items-center gap-1.5 text-[11px] world-text-muted cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(profileForm.actVerified)}
                  onChange={(e) => setProfileForm({ ...profileForm, actVerified: e.target.checked })}
                />
                Official ACT verified
              </label>
            </div>
          </div>

          {/* English Proficiency: IELTS, TOEFL, DET */}
          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[var(--world-border)]">
            <div className="space-y-1">
              <label className="block world-text-muted">IELTS</label>
              <input
                type="number"
                step="0.5"
                min={0}
                max={9}
                value={profileForm.ieltsScore ?? ''}
                onChange={(e) =>
                  setProfileForm({
                    ...profileForm,
                    ieltsScore: e.target.value ? Number(e.target.value) : null,
                  })
                }
                placeholder="None"
                className="world-input w-full px-2 py-2 font-mono"
              />
              <label className="flex items-center gap-1 text-[10px] world-text-muted cursor-pointer">
                <input
                  type="checkbox"
                  checked={profileForm.ieltsVerified}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, ieltsVerified: e.target.checked })
                  }
                />
                Verified
              </label>
            </div>
            <div className="space-y-1">
              <label className="block world-text-muted">TOEFL iBT</label>
              <input
                type="number"
                min={0}
                max={120}
                value={profileForm.toeflScore ?? ''}
                onChange={(e) =>
                  setProfileForm({
                    ...profileForm,
                    toeflScore: e.target.value ? Number(e.target.value) : null,
                  })
                }
                placeholder="None"
                className="world-input w-full px-2 py-2 font-mono"
              />
              <label className="flex items-center gap-1 text-[10px] world-text-muted cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(profileForm.toeflVerified)}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, toeflVerified: e.target.checked })
                  }
                />
                Verified
              </label>
            </div>
            <div className="space-y-1">
              <label className="block world-text-muted">DET</label>
              <input
                type="number"
                min={10}
                max={160}
                value={profileForm.detScore ?? ''}
                onChange={(e) =>
                  setProfileForm({
                    ...profileForm,
                    detScore: e.target.value ? Number(e.target.value) : null,
                  })
                }
                placeholder="None"
                className="world-input w-full px-2 py-2 font-mono"
              />
              <label className="flex items-center gap-1 text-[10px] world-text-muted cursor-pointer">
                <input
                  type="checkbox"
                  checked={profileForm.detVerified}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, detVerified: e.target.checked })
                  }
                />
                Verified
              </label>
            </div>
          </div>

          {/* Regional Languages: German & HSK */}
          <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-[var(--world-border)]">
            <div className="space-y-1">
              <label className="block world-text-muted">German Level</label>
              <input
                type="text"
                value={profileForm.germanLevel ?? ''}
                onChange={(e) => setProfileForm({ ...profileForm, germanLevel: e.target.value })}
                placeholder="e.g., B2 / TestDaF 4x4"
                className="world-input w-full px-2.5 py-2"
              />
              <label className="flex items-center gap-1 text-[10px] world-text-muted cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(profileForm.germanVerified)}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, germanVerified: e.target.checked })
                  }
                />
                Certificate verified
              </label>
            </div>
            <div className="space-y-1">
              <label className="block world-text-muted">Chinese HSK</label>
              <input
                type="text"
                value={profileForm.hskLevel ?? ''}
                onChange={(e) => setProfileForm({ ...profileForm, hskLevel: e.target.value })}
                placeholder="e.g., HSK 5 (210)"
                className="world-input w-full px-2.5 py-2"
              />
              <label className="flex items-center gap-1 text-[10px] world-text-muted cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(profileForm.hskVerified)}
                  onChange={(e) =>
                    setProfileForm({ ...profileForm, hskVerified: e.target.checked })
                  }
                />
                Certificate verified
              </label>
            </div>
          </div>

          {/* Recommenders & Financial Aid */}
          <div className="pt-2 border-t border-[var(--world-border)] space-y-2">
            <div>
              <label className="block world-text-muted mb-1">Confirmed Recommenders Count</label>
              <input
                type="number"
                min={0}
                max={10}
                value={profileForm.recommendersIdentified}
                onChange={(e) =>
                  setProfileForm({
                    ...profileForm,
                    recommendersIdentified: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="world-input w-full px-2.5 py-2 font-mono"
              />
            </div>
            <label className="flex items-center gap-2 world-text cursor-pointer">
              <input
                type="checkbox"
                checked={profileForm.financialAidNeeded}
                onChange={(e) =>
                  setProfileForm({ ...profileForm, financialAidNeeded: e.target.checked })
                }
              />
              Requires international financial aid / scholarship
            </label>
          </div>

          <button
            type="submit"
            className="world-btn-primary w-full py-2.5 text-xs font-medium rounded-xl"
          >
            Save Profile &amp; Recalculate Live
          </button>
          {profileSavedMsg && (
            <div className="text-[var(--accent-sage)] text-xs motion-tab-enter">
              {profileSavedMsg}
            </div>
          )}
        </form>
      </section>
  );

  return (
    <div className="space-y-5 motion-tab-enter">
      {/* TOP LEVEL-3 WORKSPACE MODE SWITCHER */}
      <div className="world-panel px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setLevel3Mode('chance_me_studio')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
              level3Mode === 'chance_me_studio'
                ? 'world-btn-primary'
                : 'world-btn-soft'
            }`}
          >
            <FileCheck2 className="w-3.5 h-3.5 shrink-0" />
            <span>Chance Me Readiness Report (5-Step)</span>
            {savedReports.length > 0 && (
              <span className="font-mono tabular-nums opacity-85">
                · {savedReports.length} saved
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setLevel3Mode('live_checklist')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
              level3Mode === 'live_checklist'
                ? 'world-btn-primary'
                : 'world-btn-soft'
            }`}
          >
            <ClipboardList className="w-3.5 h-3.5 shrink-0" />
            <span>Quick Profile &amp; Live Checklist</span>
          </button>
        </div>

        {level3Mode === 'chance_me_studio' && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowQuickProfileInline((v) => !v)}
              className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap"
            >
              <UserCircle2 className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
              {showQuickProfileInline ? 'Hide Quick-Edit Profile' : 'Quick-Edit Profile'}
            </button>
          </div>
        )}
      </div>

      {level3Mode === 'chance_me_studio' ? (
        showQuickProfileInline ? (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {quickProfileSection}
            <div className="xl:col-span-8 min-w-0">
              <ChanceMeReportWorkflow
                universities={universities}
                selectedUniversity={selectedUniversity}
                savedUniversities={savedUniversities}
                savedReports={savedReports}
                legacyAssessment={assessment}
                studentProfile={studentProfile}
                activities={activities}
                essays={essays}
                extracurriculars={extracurriculars}
                universityNotes={universityNotes}
                opportunities={opportunities}
                onSelectUniversity={onSelectUniversity}
                onSaveReport={onSaveReport}
                onDeleteReport={onDeleteReport}
                onTriggerAction={onTriggerChanceMeAction}
                onOpenFullProfile={onOpenFullProfile}
                onToggleQuickProfileDrawer={() => setShowQuickProfileInline((v) => !v)}
                onSaveAssessmentToJournal={onSaveAssessmentToJournal}
                onSaveRecommendationNote={onSaveRecommendationNote}
                onAskAstraAboutUniversity={onAskAstraAboutUniversity}
              />
            </div>
          </div>
        ) : (
          <ChanceMeReportWorkflow
            universities={universities}
            selectedUniversity={selectedUniversity}
            savedUniversities={savedUniversities}
            savedReports={savedReports}
            legacyAssessment={assessment}
            studentProfile={studentProfile}
            activities={activities}
            essays={essays}
            extracurriculars={extracurriculars}
            universityNotes={universityNotes}
            opportunities={opportunities}
            onSelectUniversity={onSelectUniversity}
            onSaveReport={onSaveReport}
            onDeleteReport={onDeleteReport}
            onTriggerAction={onTriggerChanceMeAction}
            onOpenFullProfile={onOpenFullProfile}
            onToggleQuickProfileDrawer={() => setShowQuickProfileInline((v) => !v)}
            onSaveAssessmentToJournal={onSaveAssessmentToJournal}
            onSaveRecommendationNote={onSaveRecommendationNote}
            onAskAstraAboutUniversity={onAskAstraAboutUniversity}
          />
        )
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* LEFT COLUMN: MY ACADEMIC RECORD PROFILE (SYNCED LIVE WITH LEVEL 3 & LEVEL 1) */}
          {quickProfileSection}

          {/* RIGHT COLUMN: STAGE 5.2 PERSONAL APPLICATION ASSESSMENT & MULTI-UNIVERSITY COMPARISON */}
          <section className="lg:col-span-8 space-y-5">
        <div className="world-panel p-6 space-y-5">
          {/* Top Header & Selector */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[var(--world-border)]">
            <div>
              <div className="text-xs world-text-muted">
                Level 3 Personal Application Assessment · Automatic Live Recalculation
              </div>
              <h2 className="font-serif-display text-xl font-semibold world-text mt-0.5">
                {selectedUniversity.name}
              </h2>
              <div className="text-[11px] world-text-soft">
                {selectedUniversity.specificCountry ?? selectedUniversity.country} ·{' '}
                {selectedUniversity.city} · {selectedUniversity.teachingLanguage ?? 'English'}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedUniversity.id}
                onChange={(e) => onSelectUniversity(e.target.value)}
                className="world-input px-3 py-1.5 text-xs font-medium max-w-[240px]"
                aria-label="Select university for Level 3 assessment"
              >
                {universities.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.specificCountry ?? u.country})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setShowComparePanel((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                  showComparePanel
                    ? 'bg-[var(--accent-primary-soft)] border-[var(--accent-primary)] world-text'
                    : 'world-btn-soft'
                }`}
              >
                <Scale className="w-3.5 h-3.5" />
                Compare ({comparisonEntries.length}/3)
              </button>
            </div>
          </div>

          {/* 4 CLEAR SUMMARY CARDS (STAGE 5.2B) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="world-inset p-4 space-y-1">
              <div className="text-[11px] world-text-soft font-medium">
                1. Published Eligibility Check
              </div>
              <div className="text-sm font-semibold world-text">{assessment.eligibilityStatus}</div>
              <div className="text-[11px] world-text-muted">
                {assessment.requirementsMissing.length === 0
                  ? 'Core published checklist requirements are recorded (verify official documents).'
                  : `${assessment.requirementsMissing.length} published requirement(s) still missing or below benchmark.`}
              </div>
            </div>

            <div className="world-inset p-4 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] world-text-soft font-medium">
                  2. Application Readiness
                </span>
                <span className="font-mono text-xs font-semibold tabular-nums world-text">
                  {assessment.readinessCompletedCount} / {assessment.readinessApplicableCount} ({readinessPct}%)
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-[var(--world-border)] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${readinessPct}%`,
                    backgroundColor: 'var(--accent-sage)',
                  }}
                />
              </div>
              <div className="text-[11px] world-text-muted leading-snug">
                {assessment.readinessFormulaNote}
              </div>
            </div>

            <div className="world-inset p-4 space-y-1">
              <div className="text-[11px] world-text-soft font-medium">3. Evidence Strength</div>
              <div className="text-sm font-semibold world-text">
                {assessment.evidenceStrengthLabel}
              </div>
              <div className="text-[11px] world-text-muted font-mono tabular-nums">
                {assessment.evidenceAvailable.length} verified artifact(s) ·{' '}
                {assessment.practiceAssessmentsCount} practice test(s) logged
              </div>
            </div>

            <div className="world-inset p-4 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] world-text-soft font-medium">
                  4. Potentially Eligible Opportunities
                </span>
                <button
                  type="button"
                  onClick={onOpenOpportunityRadar}
                  className="text-[11px] font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
                >
                  Open Radar →
                </button>
              </div>
              <div className="text-sm font-semibold world-text font-mono tabular-nums">
                {assessment.potentiallyEligibleScholarships.length} Institutional ·{' '}
                {assessment.savedOpportunitiesCount} Saved Radar
              </div>
              <div className="text-[11px] world-text-muted">
                Verify nationality, deadline, and merit/need rules on official pages.
              </div>
            </div>
          </div>

          {/* EXPLICIT 6-CONCEPT SEPARATION: ACADEMIC PERFORMANCE, SCHOLARSHIP ELIGIBILITY & ADMISSION UNCERTAINTY */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="world-inset p-3.5 space-y-1">
              <div className="text-[11px] font-semibold world-text">
                Academic Performance (Separate from Readiness &amp; Odds)
              </div>
              <p className="world-text-muted leading-relaxed">
                {assessment.academicPerformanceSummary}
              </p>
            </div>
            <div className="world-inset p-3.5 space-y-1">
              <div className="text-[11px] font-semibold world-text">
                Scholarship Eligibility (Verified Separately)
              </div>
              <p className="world-text-muted leading-relaxed">
                {assessment.scholarshipEligibilitySummary}
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-xl border border-[var(--world-border-strong)] bg-[var(--world-surface-soft)] flex items-start gap-2.5 text-xs world-text-muted">
            <AlertCircle className="w-4 h-4 text-[var(--accent-earth)] shrink-0 mt-0.5" />
            <div>
              <strong className="world-text">Admission Uncertainty (Separate from Eligibility &amp; Readiness):</strong>{' '}
              {assessment.admissionUncertaintyNotice}
            </div>
          </div>

          {/* ACTION BAR: SAVE TO JOURNAL / SAVE RECOMMENDATION NOTE / ASK ASTRA */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-serif-display text-base font-semibold world-text">
              Requirement-by-Requirement Status &amp; Direct Prep Actions
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onSaveRecommendationNote(
                    selectedUniversity,
                    assessment,
                    comparisonEntries.map((c) => c.uni)
                  )
                }
                className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5 text-[var(--accent-secondary)]" />
                Save Recommendation &amp; Comparison Note
              </button>
              <button
                type="button"
                onClick={() => onSaveAssessmentToJournal(selectedUniversity, assessment)}
                className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap"
              >
                <BookMarked className="w-3.5 h-3.5 text-[var(--accent-sage)]" />
                Save to Journal
              </button>
              <button
                type="button"
                onClick={() => onAskAstraAboutUniversity(selectedUniversity)}
                className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                Ask Astra Mentor
              </button>
            </div>
          </div>

          {/* 6-STATE HONEST REQUIREMENT ITEMS WITH CLICKABLE SHARED-MODULE ACTIONS & PER-REQUIREMENT ASTRA EXPLAINER */}
          <div className="divide-y divide-[var(--world-border)] border-t border-b border-[var(--world-border)]">
            {assessment.requirementItems.map((item) => (
              <div
                key={item.key}
                className="py-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-3 text-xs"
              >
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <span className="font-semibold world-text">{item.label}</span>
                    <StatusGlyph status={item.status} />
                  </div>
                  <p className="world-text-muted leading-relaxed">{item.detail}</p>
                  {item.evidenceNote && (
                    <div className="text-[11px] world-text-soft">{item.evidenceNote}</div>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      onAskAstraAboutUniversity(selectedUniversity, item.label, item.key)
                    }
                    className="world-btn-soft inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-medium whitespace-nowrap"
                    title={`Ask Astra to explain ${item.label} for ${selectedUniversity.name}`}
                  >
                    <Sparkles className="w-3 h-3 text-[var(--accent-primary)]" />
                    Explain
                  </button>
                  {item.actionLabel && (
                    <button
                      type="button"
                      onClick={() => onOpenRequirementAction(item, selectedUniversity)}
                      className="world-btn-soft inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-medium whitespace-nowrap"
                    >
                      <span>{item.actionLabel}</span>
                      <ArrowRight className="w-3 h-3 text-[var(--accent-primary)]" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* STAGE 5.2 PART B — ALL 7 STRUCTURED ASSESSMENT SECTIONS */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
            {/* 1. Requirements backed by actual records */}
            <div className="world-inset p-4 space-y-2">
              <h4 className="font-semibold world-text">
                1. Requirements Backed by Actual Records ({assessment.requirementsSatisfied.length})
              </h4>
              {assessment.requirementsSatisfied.length === 0 ? (
                <p className="world-text-soft">
                  No published requirements are currently backed by recorded data yet.
                </p>
              ) : (
                <ul className="space-y-1.5 world-text-muted pl-4 list-disc">
                  {assessment.requirementsSatisfied.map((req, idx) => (
                    <li key={idx}>
                      <strong className="world-text">{req.label}:</strong> {req.evidence}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* 2. Requirements missing or unverified */}
            <div className="world-inset p-4 space-y-2">
              <h4 className="font-semibold world-text">
                2. Requirements Missing or Unverified ({assessment.requirementsMissing.length})
              </h4>
              {assessment.requirementsMissing.length === 0 ? (
                <p className="world-text-soft">
                  All core checklist items are recorded — verify official documents before portal submission.
                </p>
              ) : (
                <ul className="space-y-1.5 world-text-muted pl-4 list-disc">
                  {assessment.requirementsMissing.map((req, idx) => (
                    <li key={idx}>
                      <strong className="world-text">{req.label}:</strong> {req.detail}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* 3. Requirements that need improvement */}
            <div className="world-inset p-4 space-y-2">
              <h4 className="font-semibold world-text">
                3. Requirements That Need Improvement ({assessment.areasNeedingImprovement.length})
              </h4>
              {assessment.areasNeedingImprovement.length === 0 ? (
                <p className="world-text-soft">
                  No improvement gaps flagged beyond missing/unverified checklist items.
                </p>
              ) : (
                <ul className="space-y-1.5 world-text-muted pl-4 list-disc">
                  {assessment.areasNeedingImprovement.map((area, idx) => (
                    <li key={idx}>{area}</li>
                  ))}
                </ul>
              )}
            </div>

            {/* 4. Evidence already available (and still needed) */}
            <div className="world-inset p-4 space-y-2">
              <h4 className="font-semibold world-text">
                4. Evidence Already Available ({assessment.evidenceAvailable.length})
              </h4>
              {assessment.evidenceAvailable.length === 0 ? (
                <p className="world-text-soft">
                  No verified official documents or substantiated portfolio artifacts recorded yet.
                </p>
              ) : (
                <ul className="space-y-1 world-text-muted pl-4 list-disc">
                  {assessment.evidenceAvailable.map((e, i) => (
                    <li key={i}>{e}</li>
                  ))}
                </ul>
              )}
              {assessment.evidenceStillNeeded.length > 0 && (
                <div className="pt-2 border-t border-[var(--world-border)] space-y-1">
                  <div className="text-[11px] font-semibold world-text-soft">
                    Evidence Still Needed ({assessment.evidenceStillNeeded.length})
                  </div>
                  <ul className="space-y-1 world-text-soft pl-4 list-disc">
                    {assessment.evidenceStillNeeded.slice(0, 5).map((e, i) => (
                      <li key={i}>{e}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          {/* 5. Recommended Next Actions */}
          <div className="world-inset p-4 space-y-2.5 text-xs">
            <h4 className="font-semibold world-text">
              5. Recommended Next Actions ({assessment.recommendedNextActions.length})
            </h4>
            {assessment.recommendedNextActions.length === 0 ? (
              <p className="world-text-soft">
                All core tracked items have initial records. Review deadlines and verify official portal transmissions.
              </p>
            ) : (
              <ol className="space-y-1.5 world-text-muted pl-5 list-decimal">
                {assessment.recommendedNextActions.map((act, idx) => (
                  <li key={idx}>{act}</li>
                ))}
              </ol>
            )}
          </div>

          {/* 6. Scholarships to verify eligibility for */}
          <div className="pt-4 border-t border-[var(--world-border)] space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-semibold world-text">
                6. Scholarships to Verify Eligibility For (
                {assessment.potentiallyEligibleScholarships.length})
              </h4>
              <button
                type="button"
                onClick={onOpenOpportunityRadar}
                className="world-btn-soft inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap"
              >
                <Radar className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                Open Opportunity Radar
              </button>
            </div>
            {assessment.potentiallyEligibleScholarships.length === 0 ? (
              <p className="world-text-soft">
                No dedicated institutional international scholarships listed for {selectedUniversity.name}. Check country-level scholarships in Level 1 or Opportunity Radar.
              </p>
            ) : (
              assessment.potentiallyEligibleScholarships.map((sch) => (
                <div
                  key={sch.id}
                  className="world-inset p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <div className="font-medium world-text">{sch.name}</div>
                    <div className="world-text-muted">
                      {sch.coverage} · Deadline: {sch.deadline}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => onSaveScholarshipToRadar(sch, selectedUniversity)}
                      className="text-[11px] font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
                    >
                      + Save to Radar
                    </button>
                    <a
                      href={sch.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[11px] text-[var(--accent-sky)] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      Official Rules <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* 7. Important Deadlines and Warnings */}
          <div className="pt-4 border-t border-[var(--world-border)] space-y-2 text-xs">
            <h4 className="font-semibold world-text flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-[var(--accent-earth)]" />
              7. Important Deadlines &amp; Verification Warnings ({assessment.deadlineWarnings.length})
            </h4>
            <ul className="space-y-1.5 world-text-muted pl-4 list-disc">
              {assessment.deadlineWarnings.map((warn, idx) => (
                <li key={idx}>{warn}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* SIDE-BY-SIDE UNIVERSITY COMPARISON SYSTEM (UP TO 3 UNIVERSITIES) */}
        {showComparePanel && (
          <section className="world-panel p-6 space-y-4 motion-tab-enter">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-serif-display text-base font-semibold world-text">
                  Side-by-Side University Comparison ({comparisonEntries.length}/3)
                </h3>
                <p className="text-xs world-text-muted">
                  Compare published criteria, readiness ratios, tuition tiers, and financial aid across up to 3 universities using your live academic record.
                </p>
              </div>
              {comparisonEntries.length < 3 && (
                <div className="flex items-center gap-2">
                  <select
                    value={comparePickerId}
                    onChange={(e) => setComparePickerId(e.target.value)}
                    className="world-input px-2.5 py-1.5 text-xs max-w-[200px]"
                  >
                    <option value="">Add university to compare...</option>
                    {universities
                      .filter(
                        (u) =>
                          u.id !== selectedUniversity.id && !compareIds.includes(u.id)
                      )
                      .map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name} ({u.specificCountry ?? u.country})
                        </option>
                      ))}
                  </select>
                  <button
                    type="button"
                    disabled={!comparePickerId}
                    onClick={() => {
                      if (!comparePickerId) return;
                      setCompareIds((prev) => [...prev, comparePickerId].slice(0, 2));
                      setComparePickerId('');
                    }}
                    className="world-btn-primary inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium disabled:opacity-45"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add
                  </button>
                </div>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[var(--world-border)]">
                    <th className="py-2 pr-3 font-semibold world-text-muted">Dimension</th>
                    {comparisonEntries.map(({ uni }) => (
                      <th key={uni.id} className="py-2 px-3 font-semibold world-text min-w-[170px]">
                        <div className="flex items-center justify-between gap-2">
                          <span>{uni.name}</span>
                          {uni.id !== selectedUniversity.id && (
                            <button
                              type="button"
                              onClick={() =>
                                setCompareIds((prev) => prev.filter((id) => id !== uni.id))
                              }
                              className="world-text-soft hover:text-[var(--accent-primary)] cursor-pointer"
                              aria-label={`Remove ${uni.name} from comparison`}
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--world-border)]">
                  <tr>
                    <td className="py-2.5 pr-3 font-medium world-text-muted">Location &amp; Language</td>
                    {comparisonEntries.map(({ uni }) => (
                      <td key={uni.id} className="py-2.5 px-3 world-text">
                        {uni.specificCountry ?? uni.country} · {uni.teachingLanguage ?? 'English'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-medium world-text-muted">Published Eligibility</td>
                    {comparisonEntries.map(({ uni, evalResult }) => (
                      <td key={uni.id} className="py-2.5 px-3 font-medium world-text">
                        {evalResult.eligibilityStatus}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-medium world-text-muted">Readiness Ratio</td>
                    {comparisonEntries.map(({ uni, evalResult }) => (
                      <td key={uni.id} className="py-2.5 px-3 font-mono tabular-nums world-text">
                        {evalResult.readinessCompletedCount} / {evalResult.readinessApplicableCount} ({evalResult.evidenceStrengthLabel})
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-medium world-text-muted">Testing Policy</td>
                    {comparisonEntries.map(({ uni }) => (
                      <td key={uni.id} className="py-2.5 px-3 world-text-muted">
                        {uni.testingCategory ?? 'See profile'}
                        {uni.entranceExamName ? ` · ${uni.entranceExamName}` : ''}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-medium world-text-muted">Tuition &amp; Aid</td>
                    {comparisonEntries.map(({ uni }) => (
                      <td key={uni.id} className="py-2.5 px-3 world-text-muted">
                        {uni.tuitionTier ?? '—'} · {uni.aidTier ?? '—'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2.5 pr-3 font-medium world-text-muted">Deadline Window</td>
                    {comparisonEntries.map(({ uni }) => (
                      <td key={uni.id} className="py-2.5 px-3 world-text-muted">
                        {uni.deadlineWindow ?? 'Annual'}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        )}
          </section>
        </div>
      )}
    </div>
  );
}
