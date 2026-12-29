import React, { useEffect, useMemo, useState } from 'react';
import { useFoundation } from '../context/FoundationContext';
import {
  ChanceMeActionTarget,
  SourceAttributionType,
  UniversityCountryFilter,
  UniversityPersonalAssessment,
  UniversityProfile,
  UniversityRequirementCheckItem,
  UniversityResearchNote,
  UniversityScholarship,
  VerifiedFact,
} from '../types/foundation';
import { PrepCheatSheetSpec } from '../data/prepCheatSheets';
import { evaluateUniversityPersonalAssessment } from '../engine/evidenceEngine';
import { createId } from '../db/indexedDb';
import { EnvironmentHero } from './DesignSystem';
import { UniversityLevel1CountryDirectory } from './university/UniversityLevel1CountryDirectory';
import { UniversityLevel2Profile } from './university/UniversityLevel2Profile';
import { UniversityLevel3Assessment } from './university/UniversityLevel3Assessment';

export function UniversityExplorerView() {
  const {
    data,
    saveUniversityNote,
    deleteUniversityNote,
    saveCustomUniversitiesBatch,
    toggleSaveUniversity,
    updateSavedUniversity,
    saveReadinessReport,
    deleteReadinessReport,
    updateStudentProfile,
    saveActivity,
    saveOpportunity,
    saveJournalEntry,
    navigationIntent,
    clearNavigationIntent,
    navigateTo,
    requestConfirm,
    notify,
    setActiveUniversityContext,
    setAvatarBubbleOpen,
  } = useFoundation();

  const [levelTab, setLevelTab] = useState<'level1' | 'level2' | 'level3'>('level1');
  const [selectedCountry, setSelectedCountry] = useState<UniversityCountryFilter>('ALL');
  const [selectedSpecificCountry, setSelectedSpecificCountry] = useState<string | null>(null);
  const [selectedUniId, setSelectedUniId] = useState<string>(
    data.universities[0]?.id ?? 'uni-mit'
  );
  const [level2FocusSection, setLevel2FocusSection] = useState<string | null>(null);
  const [compareUniIds, setCompareUniIds] = useState<string[]>([]);

  const savedUniversities = useMemo(
    () => data.settings.savedUniversities ?? [],
    [data.settings.savedUniversities]
  );

  const savedReports = useMemo(
    () => data.settings.savedReadinessReports ?? [],
    [data.settings.savedReadinessReports]
  );

  const handleToggleCompareUniversity = (uniId: string) => {
    setCompareUniIds((prev) => {
      if (prev.includes(uniId)) {
        return prev.filter((id) => id !== uniId);
      }
      if (prev.length >= 4) {
        notify({
          kind: 'warning',
          title: 'Comparison limit reached (4 universities)',
          detail: 'Remove one university from Compare before adding another.',
        });
        return prev;
      }
      return [...prev, uniId];
    });
  };

  // Sync incoming navigation intents (from Home Hub, Avatar, AI Help, Profile, or Learning Academy return links)
  useEffect(() => {
    if (
      navigationIntent?.universityTab ||
      navigationIntent?.universityCountry ||
      navigationIntent?.specificCountry ||
      navigationIntent?.universityId ||
      navigationIntent?.level2Section
    ) {
      if (navigationIntent.universityCountry) {
        setSelectedCountry(navigationIntent.universityCountry);
      }
      if (navigationIntent.specificCountry !== undefined) {
        setSelectedSpecificCountry(navigationIntent.specificCountry ?? null);
      }
      if (navigationIntent.universityId) {
        setSelectedUniId(navigationIntent.universityId);
      }
      if (navigationIntent.level2Section) {
        setLevel2FocusSection(navigationIntent.level2Section);
      }
      if (navigationIntent.universityTab) {
        setLevelTab(navigationIntent.universityTab);
      }
      clearNavigationIntent();
    }
  }, [navigationIntent, clearNavigationIntent]);

  const selectedUniversity = useMemo(
    () => data.universities.find((u) => u.id === selectedUniId) ?? data.universities[0],
    [data.universities, selectedUniId]
  );

  // Keep persistent Avatar & AI Help Drawer informed about the currently inspected university
  useEffect(() => {
    if (selectedUniversity) {
      setActiveUniversityContext({
        universityId: selectedUniversity.id,
        universityName: selectedUniversity.name,
      });
    }
  }, [selectedUniversity, setActiveUniversityContext]);

  const uniNotes = useMemo(
    () =>
      selectedUniversity
        ? data.universityNotes.filter((n) => n.universityId === selectedUniversity.id)
        : [],
    [data.universityNotes, selectedUniversity]
  );

  const level3Assessment = useMemo(() => {
    if (!selectedUniversity) return null;
    return evaluateUniversityPersonalAssessment({
      university: selectedUniversity,
      profile: data.studentProfile,
      activities: data.activities,
      essays: data.essays,
      extracurriculars: data.extracurriculars,
      notes: data.universityNotes,
      opportunities: data.opportunities,
    });
  }, [
    selectedUniversity,
    data.studentProfile,
    data.activities,
    data.essays,
    data.extracurriculars,
    data.universityNotes,
    data.opportunities,
  ]);

  const distinctCountriesCount = useMemo(
    () => new Set(data.universities.map((u) => u.specificCountry ?? u.country)).size,
    [data.universities]
  );

  const handleSaveNote = async (input: {
    title: string;
    category: UniversityResearchNote['category'];
    content: string;
    sourceName: string;
    sourceUrl?: string;
    sourceType: SourceAttributionType;
  }) => {
    if (!selectedUniversity) return;
    const now = new Date().toISOString();
    await saveUniversityNote({
      id: createId('unote'),
      universityId: selectedUniversity.id,
      universityName: selectedUniversity.name,
      title: input.title,
      category: input.category,
      content: input.content,
      sourceName: input.sourceName,
      sourceUrl: input.sourceUrl,
      sourceType: input.sourceType,
      verifiedDate: now.slice(0, 10),
      createdAt: now,
      updatedAt: now,
      history: [],
    });
  };

  const handleDeleteNote = async (note: UniversityResearchNote) => {
    const ok = await requestConfirm({
      title: 'Delete university research note?',
      message: `Remove "${note.title}" for ${note.universityName}?`,
      confirmLabel: 'Delete Note',
      tone: 'danger',
    });
    if (ok) {
      await deleteUniversityNote(note.id);
    }
  };

  const handleLaunchPrepShortcut = (spec: PrepCheatSheetSpec, uni: UniversityProfile) => {
    setActiveUniversityContext({
      universityId: uni.id,
      universityName: uni.name,
      focusedRequirement: spec.label,
    });
    if (spec.targetSection === 'essay_studio') {
      navigateTo('essay_studio', {
        essayUniversityContext: `${uni.name} — ${spec.label}`,
        fromUniversityId: uni.id,
        fromUniversityName: uni.name,
      });
    } else {
      navigateTo('learning_intelligence', {
        prepDomain: spec.assessmentDomain,
        prepGroupKey: spec.defaultGroupKey,
        prepTitle: `${uni.name.split(' ')[0]} · ${spec.label}`,
        prepCheatSheetKey: spec.key,
        openCourse: true,
        fromUniversityId: uni.id,
        fromUniversityName: uni.name,
      });
    }
  };

  const handleOpenRequirementAction = (
    item: UniversityRequirementCheckItem,
    uni: UniversityProfile
  ) => {
    setActiveUniversityContext({
      universityId: uni.id,
      universityName: uni.name,
      focusedRequirement: item.label,
      focusedRequirementKey: item.key,
    });
    if (item.key === 'institutional_research') {
      setSelectedUniId(uni.id);
      setLevel2FocusSection(null);
      setLevelTab('level2');
      return;
    }
    if (item.key === 'supporting_documents' || item.actionSection === 'university_explorer') {
      setSelectedUniId(uni.id);
      setLevel2FocusSection('supporting_docs');
      setLevelTab('level2');
      return;
    }
    if (item.actionSection === 'learning_intelligence') {
      navigateTo('learning_intelligence', {
        prepDomain: item.actionDomain ?? 'SAT',
        prepGroupKey: item.actionGroupKey,
        prepTitle: `${uni.name.split(' ')[0]} · ${item.label}`,
        prepCheatSheetKey: item.actionCheatSheetKey,
        openCourse: true,
        fromUniversityId: uni.id,
        fromUniversityName: uni.name,
      });
      return;
    }
    if (item.actionSection === 'essay_studio') {
      navigateTo('essay_studio', {
        essayUniversityContext: `${uni.name} — ${item.label}`,
        fromUniversityId: uni.id,
        fromUniversityName: uni.name,
      });
      return;
    }
    if (item.actionSection === 'extracurricular_radar') {
      navigateTo('extracurricular_radar', {
        radarTab: item.actionRadarTab ?? 'extracurriculars',
      });
      return;
    }
    if (item.actionSection === 'focus_matrix') {
      navigateTo('focus_matrix', { focusAnchor: 'matrix' });
      return;
    }
    if (item.actionSection === 'profile') {
      navigateTo('profile');
      return;
    }
    navigateTo('journals_library', { journalSection: 'student_personal' });
  };

  const handleTriggerChanceMeAction = (
    target: ChanceMeActionTarget,
    uni: UniversityProfile
  ) => {
    setActiveUniversityContext({
      universityId: uni.id,
      universityName: uni.name,
      focusedRequirement: target.label,
    });
    if (target.targetSection === 'learning_intelligence') {
      navigateTo('learning_intelligence', {
        prepDomain: target.domain ?? 'Mathematics',
        prepGroupKey: target.groupKey,
        prepTitle: `${uni.name.split(' ')[0]} · ${target.label}`,
        prepCheatSheetKey: target.cheatSheetKey,
        openCourse: true,
        fromUniversityId: uni.id,
        fromUniversityName: uni.name,
      });
      return;
    }
    if (target.targetSection === 'essay_studio') {
      navigateTo('essay_studio', {
        essayUniversityContext: `${uni.name} — ${target.label}`,
        fromUniversityId: uni.id,
        fromUniversityName: uni.name,
      });
      return;
    }
    if (target.targetSection === 'extracurricular_radar') {
      navigateTo('extracurricular_radar', {
        radarTab: target.radarTab ?? 'extracurriculars',
      });
      return;
    }
    if (target.targetSection === 'profile') {
      navigateTo('profile');
      return;
    }
    if (target.targetSection === 'university_explorer') {
      setSelectedUniId(uni.id);
      setLevel2FocusSection(target.level2Section ?? null);
      setLevelTab('level2');
      return;
    }
    if (target.targetSection === 'focus_matrix') {
      navigateTo('focus_matrix', { focusAnchor: 'matrix' });
      return;
    }
    navigateTo('journals_library', { journalSection: 'student_personal' });
  };

  // Connect official university deadline directly to the Activity Calendar (as a planned milestone — 0 XP until completed!)
  const handleAddDeadlineToCalendar = async (deadline: VerifiedFact, uni: UniversityProfile) => {
    const today = new Date().toISOString().slice(0, 10);
    await saveActivity(
      {
        dedupeKey: `uni_deadline_${uni.id}_${deadline.id}`,
        categoryId: 'm09',
        module: 'university',
        recordType: 'university_research',
        title: `Deadline Check: ${uni.name} — ${deadline.label}`,
        description: `Published deadline: ${deadline.value}. Source: ${deadline.sourceName} (Verified ${deadline.verifiedDate}).`,
        status: 'planned',
        activityDate: today,
        durationMinutes: null,
        subject: uni.name,
        relatedEntityId: uni.id,
        relatedEntityType: 'university',
        evidence: [
          {
            id: createId('ev'),
            type: 'link',
            summary: `${deadline.sourceName} (${deadline.sourceUrl})`,
            sourceUrl: deadline.sourceUrl,
            createdAt: new Date().toISOString(),
          },
        ],
        sourceInfo: {
          originModule: 'university',
          sourceType: deadline.sourceType,
          sourceUrl: deadline.sourceUrl,
          verificationDate: deadline.verifiedDate,
        },
      },
      `Scheduled university deadline reminder for ${uni.name} on Activity Calendar.`
    );
    notify({
      kind: 'success',
      title: 'Deadline added to Activity Calendar',
      detail: `${uni.name} · ${deadline.label} (${deadline.value}) saved as a planned milestone.`,
    });
  };

  // Connect university scholarship directly to Opportunity Radar (defaults honestly to 'not_checked')
  const handleSaveScholarshipToRadar = async (
    sch: UniversityScholarship,
    uni: UniversityProfile
  ) => {
    const now = new Date().toISOString();
    await saveOpportunity({
      id: createId('opp'),
      title: `${sch.name} (${uni.name})`,
      provider: uni.name,
      type: 'scholarship',
      officialUrl: sch.sourceUrl,
      deadline: sch.deadline,
      eligibilityCriteria: sch.eligibilitySummary,
      nationalityRestrictions: sch.internationalEligible
        ? 'Open to eligible international applicants (verify exact country list on official site)'
        : 'Verify citizenship eligibility on official site',
      fundingInfo: sch.coverage,
      verificationDate: sch.verifiedDate,
      sourceType: sch.sourceType,
      qualificationStatus: 'not_checked',
      applicationStatus: 'researching',
      notes: `Saved from ${uni.name} University Explorer profile. Verify current cycle rules before applying.`,
      createdAt: now,
      updatedAt: now,
      history: [],
    });
  };

  // Connect university profile or Level 3 readiness snapshot to Student Personal Journal
  const handleCopySummaryToJournal = async (uni: UniversityProfile) => {
    const now = new Date().toISOString();
    await saveJournalEntry({
      id: createId('jrnl'),
      section: 'student_personal',
      title: `University Research Snapshot: ${uni.name}`,
      date: now.slice(0, 10),
      status: 'completed',
      dailyActivities: `Reviewed ${uni.name} (${uni.specificCountry ?? uni.country}) undergraduate CS admission requirements, deadlines, and funding.`,
      keyLearning: `Programs: ${uni.programs.join(', ')}. Testing: ${uni.testingPolicy}. Language: ${uni.languageRequirements}. Aid: ${uni.financialAidPolicy}`,
      goals: `Verify current cycle deadlines (${uni.deadlines.map((d) => `${d.label}: ${d.value}`).join('; ')}) and prepare required evidence.`,
      sourceUrl: uni.officialAdmissionsUrl,
      createdAt: now,
      updatedAt: now,
      history: [],
    });
  };

  const handleSaveAssessmentToJournal = async (
    uni: UniversityProfile,
    assessment: UniversityPersonalAssessment
  ) => {
    const now = new Date().toISOString();
    await saveJournalEntry({
      id: createId('jrnl'),
      section: 'student_personal',
      title: `Readiness Assessment: ${uni.name} (${assessment.readinessCompletedCount}/${assessment.readinessApplicableCount})`,
      date: now.slice(0, 10),
      status: 'completed',
      dailyActivities: `Ran Level 3 Personal Application Assessment for ${uni.name}.`,
      keyLearning: `Eligibility: ${assessment.eligibilityStatus}. Readiness: ${assessment.readinessSummary}. Evidence Strength: ${assessment.evidenceStrengthLabel}.`,
      missedTasks:
        assessment.requirementsMissing.length > 0
          ? `Missing items: ${assessment.requirementsMissing.map((m) => m.label).join('; ')}`
          : 'No published checklist items missing (verify official documents).',
      goals: assessment.recommendedNextActions.join(' '),
      sourceUrl: uni.officialAdmissionsUrl,
      createdAt: now,
      updatedAt: now,
      history: [],
    });
  };

  const handleSaveRecommendationNote = async (
    uni: UniversityProfile,
    assessment: UniversityPersonalAssessment,
    comparedUnis: UniversityProfile[]
  ) => {
    const now = new Date().toISOString();
    const comparedLine =
      comparedUnis.length > 1
        ? `Compared alongside: ${comparedUnis.map((u) => u.name).join(' vs. ')}. `
        : '';
    const nextActionsLine =
      assessment.recommendedNextActions.length > 0
        ? `Next actions: ${assessment.recommendedNextActions.slice(0, 3).join(' ')}`
        : 'All tracked checklist items recorded; verify official portal submissions.';
    await saveUniversityNote({
      id: createId('unote'),
      universityId: uni.id,
      universityName: uni.name,
      title: `Recommendation & Readiness Note (${assessment.readinessCompletedCount}/${assessment.readinessApplicableCount})`,
      category: 'Admissions Priorities',
      content: `${comparedLine}Eligibility: ${assessment.eligibilityStatus}. Readiness: ${assessment.readinessSummary}. Evidence: ${assessment.evidenceStrengthLabel}. ${nextActionsLine}`,
      sourceName: `${uni.name} Official Admissions & Level 3 Live Assessment`,
      sourceUrl: uni.officialAdmissionsUrl,
      sourceType: 'official',
      verifiedDate: now.slice(0, 10),
      createdAt: now,
      updatedAt: now,
      history: [],
    });
    notify({
      kind: 'success',
      title: 'Recommendation & Comparison Note saved',
      detail: `Saved to ${uni.name} research notes, Activity Ledger, and Home Hub.`,
    });
  };

  const handleAskAstraAboutUniversity = (
    uni: UniversityProfile,
    focusedReq?: string,
    focusedReqKey?: string
  ) => {
    setActiveUniversityContext({
      universityId: uni.id,
      universityName: uni.name,
      focusedRequirement: focusedReq,
      focusedRequirementKey: focusedReqKey,
    });
    setAvatarBubbleOpen(true);
  };

  return (
    <div className="space-y-6">
      <EnvironmentHero
        environment="scholar"
        compact
        kicker={`Global Scholar Academy · ${data.universities.length} Universities across ${distinctCountriesCount} Countries`}
        title="University Admissions & Research Explorer"
        description="Official country systems, multi-criteria CS directory, Common Data Set & non-US admissions criteria, preparation shortcuts into your shared academy, and evidence-first personal readiness without invented admission probabilities."
        actions={
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0C1022]/65 border border-[#EBD09B]/28 backdrop-blur-xs">
            {(
              [
                ['level1', 'Level 1 · Country'],
                ['level2', 'Level 2 · Profile'],
                ['level3', 'Level 3 · Assessment'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setLevelTab(key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  levelTab === key
                    ? 'bg-[#E2B463] text-[#171222]'
                    : 'text-[#E3DCEB] hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        }
      />

      {levelTab === 'level1' && (
        <UniversityLevel1CountryDirectory
          universities={data.universities}
          universityNotes={data.universityNotes}
          studentProfile={data.studentProfile}
          activities={data.activities}
          essays={data.essays}
          extracurriculars={data.extracurriculars}
          opportunities={data.opportunities}
          savedUniversities={savedUniversities}
          compareUniIds={compareUniIds}
          selectedCountry={selectedCountry}
          selectedSpecificCountry={selectedSpecificCountry}
          onSelectCountry={setSelectedCountry}
          onSelectSpecificCountry={setSelectedSpecificCountry}
          onInspectProfile={(uniId) => {
            setSelectedUniId(uniId);
            setLevelTab('level2');
          }}
          onOpenPersonalCheck={(uniId) => {
            setSelectedUniId(uniId);
            setLevelTab('level3');
          }}
          onOpenOpportunityRadar={() =>
            navigateTo('extracurricular_radar', { radarTab: 'radar' })
          }
          onToggleSaveUniversity={toggleSaveUniversity}
          onUpdateSavedUniversity={updateSavedUniversity}
          onToggleCompareUniversity={handleToggleCompareUniversity}
          onClearCompare={() => setCompareUniIds([])}
          onImportUsaUniversities={saveCustomUniversitiesBatch}
        />
      )}

      {levelTab === 'level2' && selectedUniversity && (
        <UniversityLevel2Profile
          universities={data.universities}
          selectedUniversity={selectedUniversity}
          uniNotes={uniNotes}
          savedEntry={savedUniversities.find((s) => s.universityId === selectedUniversity.id)}
          isComparing={compareUniIds.includes(selectedUniversity.id)}
          focusSection={level2FocusSection}
          onSelectUniversity={setSelectedUniId}
          onToggleSaveUniversity={toggleSaveUniversity}
          onUpdateSavedUniversity={updateSavedUniversity}
          onToggleCompareUniversity={handleToggleCompareUniversity}
          onSaveNote={handleSaveNote}
          onDeleteNote={handleDeleteNote}
          onLaunchPrepShortcut={handleLaunchPrepShortcut}
          onAddDeadlineToCalendar={handleAddDeadlineToCalendar}
          onSaveScholarshipToRadar={handleSaveScholarshipToRadar}
          onCopySummaryToJournal={handleCopySummaryToJournal}
          onOpenLevel3={(uniId) => {
            setSelectedUniId(uniId);
            setLevelTab('level3');
          }}
          onAskAstraAboutUniversity={handleAskAstraAboutUniversity}
        />
      )}

      {levelTab === 'level3' && selectedUniversity && level3Assessment && (
        <UniversityLevel3Assessment
          universities={data.universities}
          selectedUniversity={selectedUniversity}
          savedUniversities={savedUniversities}
          savedReports={savedReports}
          assessment={level3Assessment}
          studentProfile={data.studentProfile}
          activities={data.activities}
          essays={data.essays}
          extracurriculars={data.extracurriculars}
          universityNotes={data.universityNotes}
          opportunities={data.opportunities}
          onSelectUniversity={setSelectedUniId}
          onSaveProfile={updateStudentProfile}
          onSaveReport={saveReadinessReport}
          onDeleteReport={deleteReadinessReport}
          onTriggerChanceMeAction={handleTriggerChanceMeAction}
          onOpenFullProfile={() => navigateTo('profile')}
          onOpenOpportunityRadar={() =>
            navigateTo('extracurricular_radar', { radarTab: 'radar' })
          }
          onSaveScholarshipToRadar={handleSaveScholarshipToRadar}
          onOpenRequirementAction={handleOpenRequirementAction}
          onSaveAssessmentToJournal={handleSaveAssessmentToJournal}
          onSaveRecommendationNote={handleSaveRecommendationNote}
          onAskAstraAboutUniversity={handleAskAstraAboutUniversity}
        />
      )}
    </div>
  );
}
