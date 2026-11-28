import navigationRightArrowIcon from '@ui5/webcomponents-icons/dist/navigation-right-arrow.js';
import { Bar } from '@ui5/webcomponents-react/Bar';
import { Button } from '@ui5/webcomponents-react/Button';
import { Dialog } from '@ui5/webcomponents-react/Dialog';
import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import { Text } from '@ui5/webcomponents-react/Text';
import { Title } from '@ui5/webcomponents-react/Title';
import type {
  ImportZaznam,
  ImportZpracovaniVysledek,
} from '../../../../api/import';
import { useImportTranslation } from '../../../../i18n/hooks';
import { SPACE } from '../../../../shared/utils/space';
import type { ImportActionResult } from '../../hooks/useImportAction';
import { formatPacientName } from '../../utils/formatPacientName';
import { ImportStavStatus } from '../ImportStavStatus/ImportStavStatus';
import styles from './ImportResultModal.module.css';

type ImportResultModalProps = {
  result: ImportActionResult;
  onOpenSerie: (serieId: number) => void;
  onClose: () => void;
};

type ResultItemProps = {
  vysledek: ImportZpracovaniVysledek;
  zaznam: ImportZaznam | undefined;
  onOpenSerie: (serieId: number) => void;
};

export const ImportResultModal: React.FC<ImportResultModalProps> = ({
  result: { kind, zaznamy, vysledky },
  onOpenSerie,
  onClose,
}) => {
  const { t } = useImportTranslation();

  return (
    <Dialog
      open
      headerText={
        kind === 'zpracovat'
          ? t('ResultConfirmedTitle')
          : t('ResultRejectedTitle')
      }
      footer={
        <Bar
          design="Footer"
          endContent={
            <Button design="Emphasized" onClick={onClose}>
              {t('Close')}
            </Button>
          }
        />
      }
      onClose={onClose}
    >
      <ul className={styles.results}>
        {vysledky.map((vysledek) => (
          <ResultItem
            key={vysledek.importZaznamID}
            vysledek={vysledek}
            zaznam={zaznamy.find(
              (zaznam) => zaznam.importZaznamID === vysledek.importZaznamID
            )}
            onOpenSerie={onOpenSerie}
          />
        ))}
      </ul>
    </Dialog>
  );
};

const ResultItem: React.FC<ResultItemProps> = ({
  vysledek,
  zaznam,
  onOpenSerie,
}) => {
  const { t } = useImportTranslation();
  const serieId = vysledek.stav === 'Zpracovano' ? vysledek.serieID : undefined;

  return (
    <li className={styles.result}>
      <FlexBox
        justifyContent="SpaceBetween"
        alignItems="Center"
        gap={SPACE.small}
      >
        <Title level="H2" size="H6">
          {zaznam
            ? t('ResultRecord', {
                pacient: formatPacientName(zaznam),
                kurz: zaznam.courseId,
              })
            : t('ResultUnknownRecord', { id: vysledek.importZaznamID })}
        </Title>
        <ImportStavStatus stav={vysledek.stav} />
      </FlexBox>
      {vysledek.vysledek !== undefined && <Text>{vysledek.vysledek}</Text>}
      {serieId !== undefined && (
        <Button
          className={styles.openSerie}
          design="Transparent"
          endIcon={navigationRightArrowIcon}
          onClick={() => onOpenSerie(serieId)}
        >
          {t('OpenSerie')}
        </Button>
      )}
    </li>
  );
};
