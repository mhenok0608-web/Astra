/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { FoundationProvider, useFoundation } from './context/FoundationContext';
import { LayoutShell } from './components/LayoutShell';
import { OverviewDashboard } from './components/OverviewDashboard';
import { LearningHoursAnalyticsView } from './components/LearningHoursAnalyticsView';
import { FocusAndMatrixView } from './components/FocusAndMatrixView';
import { CalendarView } from './components/CalendarView';
import { EssayStudioView } from './components/EssayStudioView';
import { LearningIntelligenceView } from './components/LearningIntelligenceView';
import { CsEntranceExamView } from './components/CsEntranceExamView';
import { DetPrepPage } from './components/DetPrepPage';
import { HskPrepPage } from './components/HskPrepPage';
import { GermanPrepPage } from './components/GermanPrepPage';
import { MathMastery13Page } from './components/MathMastery13Page';
import { SatMastery13Page } from './components/SatMastery13Page';
import { ActScience13Page } from './components/ActScience13Page';
import { BusinessAcademyView } from './components/BusinessAcademyView';
import { UniversityExplorerView } from './components/UniversityExplorerView';
import { RecommendationNotesView } from './components/RecommendationNotesView';
import { ExtracurricularAndRadarView } from './components/ExtracurricularAndRadarView';
import { JournalsAndLibraryView } from './components/JournalsAndLibraryView';
import { ExplorationHubView } from './components/ExplorationHubView';
import { PersonalStreaksXpView } from './components/PersonalStreaksXpView';
import { CompletedQuestsChallengesView } from './components/CompletedQuestsChallengesView';
import { StudentProfileView } from './components/StudentProfileView';
import { XpAndLevelsAuditView } from './components/XpAndLevelsAuditView';
import { DataVaultAndVerificationView } from './components/DataVaultAndVerificationView';
import { StarSparkle } from './components/DesignSystem';

function StageRouter() {
  const { activeSection, navigationIntent, isLoading, error, reloadAll } = useFoundation();

  React.useEffect(() => {
    if (!navigationIntent?.focusAnchor) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [activeSection, navigationIntent?.focusAnchor]);

  if (isLoading) {
    return (
      <div className="py-28 text-center space-y-4 motion-page-enter">
        <div className="mx-auto w-14 h-14 rounded-2xl world-panel flex items-center justify-center text-[var(--accent-primary)]">
          <StarSparkle className="w-6 h-6 star-twinkle" />
        </div>
        <div className="space-y-1">
          <div className="font-serif-display text-lg font-semibold world-text">
            Opening Cosmos Legacy &amp; Global Scholar Vault
          </div>
          <div className="text-xs world-text-muted">
            Restoring personal records, 19-item matrix, journals, essays, and theme from IndexedDB
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="world-panel p-6 border-[var(--accent-primary)] space-y-3 motion-page-enter">
        <div className="font-serif-display text-base font-semibold world-text">
          Storage Initialization Error
        </div>
        <div className="text-xs world-text-muted">{error}</div>
        <button
          type="button"
          onClick={reloadAll}
          className="world-btn-primary px-4 py-2 text-xs font-medium rounded-xl"
        >
          Retry Loading Database
        </button>
      </div>
    );
  }

  let view: React.ReactNode;
  switch (activeSection) {
    case 'overview':
      view = <OverviewDashboard />;
      break;
    case 'learning_hours':
      view = <LearningHoursAnalyticsView />;
      break;
    case 'focus_matrix':
      view = <FocusAndMatrixView />;
      break;
    case 'calendar':
      view = <CalendarView />;
      break;
    case 'essay_studio':
      view = <EssayStudioView />;
      break;
    case 'learning_intelligence':
      view = <LearningIntelligenceView />;
      break;
    case 'cs_entrance_exam':
      view = <CsEntranceExamView />;
      break;
    case 'det_prep':
      view = <DetPrepPage />;
      break;
    case 'hsk_prep':
      view = <HskPrepPage />;
      break;
    case 'german_prep':
      view = <GermanPrepPage />;
      break;
    case 'math_mastery_13':
      view = <MathMastery13Page />;
      break;
    case 'sat_mastery_13':
      view = <SatMastery13Page />;
      break;
    case 'act_science_13':
      view = <ActScience13Page />;
      break;
    case 'business_academy':
      view = <BusinessAcademyView />;
      break;
    case 'university_explorer':
      view = <UniversityExplorerView />;
      break;
    case 'recommendation_notes':
      view = <RecommendationNotesView />;
      break;
    case 'extracurricular_radar':
      view = <ExtracurricularAndRadarView />;
      break;
    case 'journals_library':
      view = <JournalsAndLibraryView />;
      break;
    case 'exploration_hub':
      view = <ExplorationHubView />;
      break;
    case 'personal_streaks_xp':
      view = <PersonalStreaksXpView />;
      break;
    case 'completed_quests':
      view = <CompletedQuestsChallengesView />;
      break;
    case 'xp_audit':
      view = <XpAndLevelsAuditView />;
      break;
    case 'profile':
      view = <StudentProfileView />;
      break;
    case 'data_vault':
      view = <DataVaultAndVerificationView />;
      break;
    default:
      view = <OverviewDashboard />;
      break;
  }

  return (
    <div key={activeSection} className="motion-page-enter">
      {view}
    </div>
  );
}

export default function App() {
  return (
    <FoundationProvider>
      <LayoutShell>
        <StageRouter />
      </LayoutShell>
    </FoundationProvider>
  );
}
