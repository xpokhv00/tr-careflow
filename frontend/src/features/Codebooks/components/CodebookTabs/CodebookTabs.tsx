import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import { SegmentedButton } from '@ui5/webcomponents-react/SegmentedButton';
import { SegmentedButtonItem } from '@ui5/webcomponents-react/SegmentedButtonItem';
import { Title } from '@ui5/webcomponents-react/Title';
import { useState } from 'react';
import { useCodebooksTranslation } from '../../../../i18n/hooks';
import { SPACE } from '../../../../shared/utils/space';
import { LokalitaListContainer } from '../CodebookList/LokalitaListContainer';
import { TechnikaListContainer } from '../CodebookList/TechnikaListContainer';
import { UrychlovacListContainer } from '../CodebookList/UrychlovacListContainer';
import { UzivatelListContainer } from '../UzivatelList/UzivatelListContainer';
import styles from './CodebookTabs.module.css';

const TITLE_ID = 'codebooks-title';
const CODEBOOKS = ['urychlovace', 'techniky', 'lokality', 'uzivatele'] as const;

type Codebook = (typeof CODEBOOKS)[number];

export const CodebookTabs: React.FC = () => {
  const { t } = useCodebooksTranslation();
  const [selected, setSelected] = useState<Codebook>('urychlovace');
  const labels: Record<Codebook, string> = {
    urychlovace: t('CodebookUrychlovace'),
    techniky: t('CodebookTechniky'),
    lokality: t('CodebookLokality'),
    uzivatele: t('CodebookUzivatele'),
  };

  return (
    <section className={styles.page} aria-labelledby={TITLE_ID}>
      <FlexBox
        className={styles.header}
        alignItems="Center"
        wrap="Wrap"
        gap={SPACE.small}
      >
        <Title id={TITLE_ID} level="H1" size="H5">
          {t('CodebooksTitle')}
        </Title>
        <SegmentedButton
          accessibleName={t('CodebookTypes')}
          onSelectionChange={({ detail }) =>
            setSelected(
              (current) =>
                parseCodebook(detail.selectedItems[0]?.dataset.codebook) ??
                current
            )
          }
        >
          {CODEBOOKS.map((codebook) => (
            <SegmentedButtonItem
              key={codebook}
              data-codebook={codebook}
              selected={codebook === selected}
            >
              {labels[codebook]}
            </SegmentedButtonItem>
          ))}
        </SegmentedButton>
      </FlexBox>
      {selected === 'urychlovace' && <UrychlovacListContainer />}
      {selected === 'techniky' && <TechnikaListContainer />}
      {selected === 'lokality' && <LokalitaListContainer />}
      {selected === 'uzivatele' && <UzivatelListContainer />}
    </section>
  );
};

function parseCodebook(value: string | undefined): Codebook | undefined {
  return CODEBOOKS.find((codebook) => codebook === value);
}
