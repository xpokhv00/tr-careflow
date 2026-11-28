import { Tab, TabList, TabPanel, TabPanels, Tabs } from '@carbon/react';
import { useState } from 'react';
import { useCodebooksTranslation } from '../../../../i18n/hooks';
import { LokalitaListContainer } from '../CodebookList/LokalitaListContainer';
import { TechnikaListContainer } from '../CodebookList/TechnikaListContainer';
import { UrychlovacListContainer } from '../CodebookList/UrychlovacListContainer';
import { UzivatelListContainer } from '../UzivatelList/UzivatelListContainer';

const TAB_INDEX = {
  urychlovace: 0,
  techniky: 1,
  lokality: 2,
  uzivatele: 3,
} as const;

export const CodebookTabs: React.FC = () => {
  const { t } = useCodebooksTranslation();
  const [selectedIndex, setSelectedIndex] = useState<number>(
    TAB_INDEX.urychlovace
  );

  return (
    <Tabs
      selectedIndex={selectedIndex}
      onChange={(state) => setSelectedIndex(state.selectedIndex)}
    >
      <TabList
        aria-label={t('CodebookTypes')}
        leftOverflowButtonProps={{ 'aria-label': t('TabsScrollLeft') }}
        rightOverflowButtonProps={{ 'aria-label': t('TabsScrollRight') }}
      >
        <Tab>{t('CodebookUrychlovace')}</Tab>
        <Tab>{t('CodebookTechniky')}</Tab>
        <Tab>{t('CodebookLokality')}</Tab>
        <Tab>{t('CodebookUzivatele')}</Tab>
      </TabList>
      <TabPanels>
        <TabPanel>
          {selectedIndex === TAB_INDEX.urychlovace && (
            <UrychlovacListContainer />
          )}
        </TabPanel>
        <TabPanel>
          {selectedIndex === TAB_INDEX.techniky && <TechnikaListContainer />}
        </TabPanel>
        <TabPanel>
          {selectedIndex === TAB_INDEX.lokality && <LokalitaListContainer />}
        </TabPanel>
        <TabPanel>
          {selectedIndex === TAB_INDEX.uzivatele && <UzivatelListContainer />}
        </TabPanel>
      </TabPanels>
    </Tabs>
  );
};
