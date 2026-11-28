import { Stack } from '@carbon/react';
import type { SerieDetail } from '../../../../api/serie';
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
          {
            label: t('FieldStazeni'),
            value: step2Stazeni.uzivatel?.fullName ?? noValue,
          },
          {
            label: t('FieldDatumStazeni'),
            value: formatLocalDateTime(step2Stazeni.datumCas) ?? noValue,
          },
          {
            label: t('FieldLekarZakresleni'),
            value: step3Konturace.uzivatel?.fullName ?? noValue,
          },
          {
            label: t('FieldPlanovani'),
            value: step5Planovani.uzivatel?.fullName ?? noValue,
          },
          {
            label: t('FieldDatumPlanovani'),
            value: formatLocalDateTime(step5Planovani.datumCas) ?? noValue,
          },
        ]}
      />
    </Stack>
  );
};
