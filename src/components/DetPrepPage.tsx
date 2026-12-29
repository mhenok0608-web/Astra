import React from 'react';
import { LanguageDashboardWorkspace } from './LanguageDashboardWorkspace';
import { LANG_PACK_DET } from '../data/langPackDet';

export const DetPrepPage: React.FC = () => {
  return <LanguageDashboardWorkspace pack={LANG_PACK_DET} />;
};
