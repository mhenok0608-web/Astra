import React from 'react';
import { Khan13MasteryWorkspace } from './Khan13MasteryWorkspace';
import { KHAN13_MATH_COURSE } from '../data/khan13MathCurriculum';

export const MathMastery13Page: React.FC = () => {
  return <Khan13MasteryWorkspace course={KHAN13_MATH_COURSE} />;
};
