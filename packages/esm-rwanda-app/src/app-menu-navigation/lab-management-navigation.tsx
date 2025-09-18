import React from 'react';
import { useTranslation } from 'react-i18next';
import { labManagementPath } from '../constants';

const LabManagementNavigationButton = () => {
  const { t } = useTranslation();

  return (
    <a href={labManagementPath} target="_blank" rel="noopener noreferrer">
      {t('O2LabModule', 'O2 Lab Module')}
    </a>
  );
};

export default LabManagementNavigationButton;
