import logOutIcon from '@ui5/webcomponents-icons/dist/log.js';
import menuIcon from '@ui5/webcomponents-icons/dist/menu2.js';
import { Button } from '@ui5/webcomponents-react/Button';
import { ShellBar } from '@ui5/webcomponents-react/ShellBar';
import { ShellBarItem } from '@ui5/webcomponents-react/ShellBarItem';
import { ShellBarSpacer } from '@ui5/webcomponents-react/ShellBarSpacer';
import { Text } from '@ui5/webcomponents-react/Text';
import type { AuthUser } from '../../api/session';
import { useCommonTranslation } from '../../i18n/hooks';
import { localizeUzivatelWithRole } from '../../shared/utils/localizeUzivatel';
import styles from './AppShell.module.css';

const CONTENT_SLOT = 'content';

type AppHeaderProps = {
  user: AuthUser | undefined;
  isSideNavExpanded: boolean;
  onToggleSideNav: () => void;
  onLogOut: () => void;
};

export const AppHeader: React.FC<AppHeaderProps> = ({
  user,
  isSideNavExpanded,
  onToggleSideNav,
  onLogOut,
}) => {
  const { t } = useCommonTranslation();

  return (
    <ShellBar
      primaryTitle={t('AppName')}
      secondaryTitle={t('AppTagline')}
      startButton={
        <Button
          className={styles.menuButton}
          icon={menuIcon}
          accessibleName={isSideNavExpanded ? t('CloseMenu') : t('OpenMenu')}
          accessibilityAttributes={{ expanded: isSideNavExpanded }}
          onClick={onToggleSideNav}
        />
      }
    >
      <ShellBarSpacer slot={CONTENT_SLOT} />
      {user && (
        <Text slot={CONTENT_SLOT}>{localizeUzivatelWithRole(user)}</Text>
      )}
      <ShellBarItem icon={logOutIcon} text={t('LogOut')} onClick={onLogOut} />
    </ShellBar>
  );
};
