import { Breadcrumbs } from '@ui5/webcomponents-react/Breadcrumbs';
import type { BreadcrumbsPropTypes } from '@ui5/webcomponents-react/Breadcrumbs';
import { BreadcrumbsItem } from '@ui5/webcomponents-react/BreadcrumbsItem';
import { useHref, useNavigate } from 'react-router';
import { useSerieTranslation } from '../../../../i18n/hooks';
import { ROUTE } from '../../../../routes';

type SerieDetailBreadcrumbsProps = {
  serieName: string;
};

export const SerieDetailBreadcrumbs: React.FC<SerieDetailBreadcrumbsProps> = ({
  serieName,
}) => {
  const { t } = useSerieTranslation();
  const navigate = useNavigate();
  const listHref = useHref(ROUTE.serie);

  // The link of the list is a real one, so the browser can open it in a new
  // tab; a plain click stays in the application instead of reloading it.
  const handleItemClick: BreadcrumbsPropTypes['onItemClick'] = (event) => {
    const { item, altKey, ctrlKey, metaKey, shiftKey } = event.detail;
    if (item.href && !altKey && !ctrlKey && !metaKey && !shiftKey) {
      event.preventDefault();
      void navigate(ROUTE.serie);
    }
  };

  return (
    <Breadcrumbs
      accessibleName={t('BreadcrumbLabel')}
      onItemClick={handleItemClick}
    >
      <BreadcrumbsItem href={listHref}>{t('SerieListTitle')}</BreadcrumbsItem>
      <BreadcrumbsItem>{serieName}</BreadcrumbsItem>
    </Breadcrumbs>
  );
};
