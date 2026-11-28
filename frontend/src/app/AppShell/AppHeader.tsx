import { Logout } from '@carbon/icons-react';
import {
  Header,
  HeaderGlobalAction,
  HeaderGlobalBar,
  HeaderMenuButton,
  HeaderName,
  SkipToContent,
  Theme,
} from '@carbon/react';
import { Link } from 'react-router';
import type { AuthUser } from '../../api/session';
import { useCommonTranslation } from '../../i18n/hooks';
import { ROUTE } from '../../routes';
import { localizeUzivatelWithRole } from '../../shared/utils/localizeUzivatel';
import styles from './AppShell.module.scss';
import { AppSideNav } from './AppSideNav';

type AppHeaderProps = {
  user: AuthUser | undefined;
  mainContentId: string;
  isSideNavExpanded: boolean;
  onToggleSideNav: () => void;
  onCloseSideNav: () => void;
  onLogOut: () => void;
};

export const AppHeader: React.FC<AppHeaderProps> = ({
  user,
  mainContentId,
  isSideNavExpanded,
  onToggleSideNav,
  onCloseSideNav,
  onLogOut,
}) => {
  const { t } = useCommonTranslation();

  return (
    <Theme theme="g100">
      <Header aria-label={t('AppName')}>
        <SkipToContent href={`#${mainContentId}`}>
          {t('SkipToContent')}
        </SkipToContent>
        <HeaderMenuButton
          aria-label={isSideNavExpanded ? t('CloseMenu') : t('OpenMenu')}
          aria-expanded={isSideNavExpanded}
          isActive={isSideNavExpanded}
          onClick={onToggleSideNav}
        />
        <HeaderName as={Link} to={ROUTE.root} prefix={t('AppName')}>
          {t('AppTagline')}
        </HeaderName>
        <HeaderGlobalBar>
          {user && (
            <span className={styles.user}>
              {localizeUzivatelWithRole(user)}
            </span>
          )}
          <HeaderGlobalAction
            aria-label={t('LogOut')}
            tooltipAlignment="end"
            onClick={onLogOut}
          >
            <Logout size={20} />
          </HeaderGlobalAction>
        </HeaderGlobalBar>
        <AppSideNav
          isExpanded={isSideNavExpanded}
          onNavigate={onCloseSideNav}
        />
      </Header>
    </Theme>
  );
};
