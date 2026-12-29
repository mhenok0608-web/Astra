import React from 'react';
import { LanguageDashboardWorkspace } from './LanguageDashboardWorkspace';
import { LANG_PACK_HSK } from '../data/langPackHsk';

export const HskPrepPage: React.FC = () => {
  return <LanguageDashboardWorkspace pack={LANG_PACK_HSK} />;
};
