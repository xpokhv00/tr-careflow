import { Tab } from '@ui5/webcomponents-react/Tab';
import { TabContainer } from '@ui5/webcomponents-react/TabContainer';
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
    <TabContainer>
      <Tab text={t('TabPending', { count: pendingCount })}>{pending}</Tab>
      <Tab text={t('HistoryTitle')}>{history}</Tab>
      <Tab text={t('BatchesTitle')}>{batches}</Tab>
    </TabContainer>
  );
};
