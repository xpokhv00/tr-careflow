import type { SerieDetail } from '../../../../api/serie';
import { useSerieTranslation } from '../../../../i18n/hooks';
import { DefinitionList } from '../../../../shared/components/DefinitionList/DefinitionList';
import { formatServerDateTime } from '../../../../shared/utils/date';

type SerieAuditProps = {
  serie: SerieDetail;
};

export const SerieAudit: React.FC<SerieAuditProps> = ({ serie }) => {
  const { t } = useSerieTranslation();
  const noValue = t('NoValue');

  return (
    <DefinitionList
      ariaLabel={t('SectionAudit')}
      definitions={[
        { label: t('AuditCreatedBy'), value: serie.vytvorenoKym },
        {
          label: t('AuditCreatedAt'),
          value: formatServerDateTime(serie.vytvorenoDatumCas) ?? noValue,
        },
        { label: t('AuditChangedBy'), value: serie.zmenenoKym ?? noValue },
        {
          label: t('AuditChangedAt'),
          value: formatServerDateTime(serie.zmenenoDatumCas) ?? noValue,
        },
      ]}
    />
  );
};
