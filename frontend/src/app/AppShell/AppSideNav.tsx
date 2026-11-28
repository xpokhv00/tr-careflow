import {
  Catalog,
  ChartColumn,
  Dashboard,
  DocumentImport,
  ListChecked,
  Migrate,
  UserMultiple,
} from '@carbon/icons-react';
import { SideNav, SideNavItems, SideNavLink } from '@carbon/react';
import { NavLink } from 'react-router';
import { useCommonTranslation } from '../../i18n/hooks';
import { ROUTE } from '../../routes';

type AppSideNavProps = {
  isExpanded: boolean;
  onNavigate: () => void;
};

export const AppSideNav: React.FC<AppSideNavProps> = ({
  isExpanded,
  onNavigate,
}) => {
  const { t } = useCommonTranslation();

  const items = [
    { to: ROUTE.serie, icon: ListChecked, label: t('NavSerie') },
    { to: ROUTE.pacienti, icon: UserMultiple, label: t('NavPacienti') },
    { to: ROUTE.statistika, icon: ChartColumn, label: t('NavStatistika') },
    { to: ROUTE.provozLu, icon: Dashboard, label: t('NavDashboard') },
    { to: ROUTE.ciselniky, icon: Catalog, label: t('NavCiselniky') },
    { to: ROUTE.import, icon: DocumentImport, label: t('NavImport') },
    { to: ROUTE.migrace, icon: Migrate, label: t('NavMigrace') },
  ];

  return (
    <SideNav
      aria-label={t('MainNavigation')}
      expanded={isExpanded}
      onSideNavBlur={onNavigate}
      onOverlayClick={onNavigate}
    >
      <SideNavItems>
        {items.map(({ to, icon, label }) => (
          <SideNavLink
            key={to}
            as={NavLink}
            to={to}
            renderIcon={icon}
            onClick={onNavigate}
          >
            {label}
          </SideNavLink>
        ))}
      </SideNavItems>
    </SideNav>
  );
};
