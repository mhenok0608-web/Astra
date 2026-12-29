import React from 'react';
import { Khan13MasteryWorkspace } from './Khan13MasteryWorkspace';
import { KHAN13_ACT_SCIENCE_COURSE } from '../data/khan13ActCurriculum';

export const ActScience13Page: React.FC = () => {
  return <Khan13MasteryWorkspace course={KHAN13_ACT_SCIENCE_COURSE} />;
};
