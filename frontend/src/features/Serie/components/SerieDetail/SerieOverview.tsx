import { Stack } from '@carbon/react';
import type { SerieDetail, WorkflowUserStep } from '../../../../api/serie';
import { useSerieTranslation } from '../../../../i18n/hooks';
import { DefinitionList } from '../../../../shared/components/DefinitionList/DefinitionList';
import { formatDate, formatLocalDateTime } from '../../../../shared/utils/date';

type SerieOverviewProps = {
  serie: SerieDetail;
};

export const SerieOverview: React.FC<SerieOverviewProps> = ({ serie }) => {
  const { t } = useSerieTranslation();
  const { step2Stazeni, step3Konturace, step5Planovani } = serie.workflow;
  const noValue = t('NoValue');

  const getUserName = (step: WorkflowUserStep): string =>
    step.uzivatel?.fullName ?? noValue;
  const getDateTime = (step: WorkflowUserStep): string =>
    formatLocalDateTime(step.datumCas) ?? noValue;

  return (
    <Stack gap={5}>
      <DefinitionList
        ariaLabel={t('SectionBasicInfo')}
        definitions={[
          { label: t('FieldPacient'), value: serie.pacientFullName },
          { label: t('FieldSerieName'), value: serie.name },
          {
            label: t('FieldCtSimDatum'),
            value: formatDate(serie.ctSimDatum) ?? noValue,
          },
          {
            label: t('FieldDatumZahajeni'),
            value: formatDate(serie.zahajeniDatum) ?? noValue,
          },
          { label: t('FieldOvs'), value: formatDate(serie.ovs) ?? noValue },
          {
            label: t('FieldZakresleni'),
            value: formatDate(serie.zakresleniDatum) ?? noValue,
          },
        ]}
      />
      <DefinitionList
        ariaLabel={t('SectionWorkflow')}
        definitions={[
          { label: t('FieldStazeni'), value: getUserName(step2Stazeni) },
          { label: t('FieldDatumStazeni'), value: getDateTime(step2Stazeni) },
          { label: t('FieldKonturace'), value: getUserName(step3Konturace) },
          {
            label: t('FieldDatumKonturace'),
            value: getDateTime(step3Konturace),
          },
          { label: t('FieldPlanovani'), value: getUserName(step5Planovani) },
          {
            label: t('FieldDatumPlanovani'),
            value: getDateTime(step5Planovani),
          },
        ]}
      />
    </Stack>
  );
};
