import { Tab, TabList, TabPanel, TabPanels, Tabs } from '@carbon/react';
import { useImportTranslation } from '../../../../i18n/hooks';

type ImportTabsProps = {
  pendingCount: number;
  pending: React.ReactNode;
  history: React.ReactNode;
  batches: React.ReactNode;
};

export const ImportTabs: React.FC<ImportTabsProps> = ({
  pendingCount,
  pending,
  history,
  batches,
}) => {
  const { t } = useImportTranslation();

  return (
    <Tabs>
      <TabList
        aria-label={t('ImportTabs')}
        leftOverflowButtonProps={{ 'aria-label': t('TabsScrollLeft') }}
        rightOverflowButtonProps={{ 'aria-label': t('TabsScrollRight') }}
      >
        <Tab>{t('TabPending', { count: pendingCount })}</Tab>
        <Tab>{t('HistoryTitle')}</Tab>
        <Tab>{t('BatchesTitle')}</Tab>
      </TabList>
      <TabPanels>
        <TabPanel>{pending}</TabPanel>
        <TabPanel>{history}</TabPanel>
        <TabPanel>{batches}</TabPanel>
      </TabPanels>
    </Tabs>
  );
};
