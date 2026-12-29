import React from 'react';
import { LanguageDashboardWorkspace } from './LanguageDashboardWorkspace';
import { LANG_PACK_GERMAN } from '../data/langPackGerman';

export const GermanPrepPage: React.FC = () => {
  return <LanguageDashboardWorkspace pack={LANG_PACK_GERMAN} />;
};
