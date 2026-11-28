import classNames from 'classnames';
import { NavLink } from 'react-router';
import { useCommonTranslation } from '../../i18n/hooks';
import { ROUTE } from '../../routes';
import styles from './AppShell.module.css';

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
    { to: ROUTE.serie, label: t('NavSerie') },
    { to: ROUTE.pacienti, label: t('NavPacienti') },
    { to: ROUTE.statistika, label: t('NavStatistika') },
    { to: ROUTE.provozLu, label: t('NavDashboard') },
    { to: ROUTE.ciselniky, label: t('NavCiselniky') },
    { to: ROUTE.import, label: t('NavImport') },
    { to: ROUTE.migrace, label: t('NavMigrace') },
  ];

  return (
    <nav
      className={classNames(styles.nav, isExpanded && styles.navExpanded)}
      aria-label={t('MainNavigation')}
    >
      {items.map(({ to, label }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            classNames(styles.navLink, isActive && styles.navLinkActive)
          }
          onClick={onNavigate}
        >
          {label}
        </NavLink>
      ))}
    </nav>
  );
};
