import { Content } from '@carbon/react';
import { useState } from 'react';
import { Outlet } from 'react-router';
import { useAuth } from '../../features/Auth/AuthProvider';
import { AppHeader } from './AppHeader';
import styles from './AppShell.module.scss';

const MAIN_CONTENT_ID = 'main-content';

export const AppShell: React.FC = () => {
  const { user, logOut } = useAuth();
  const [isSideNavExpanded, setIsSideNavExpanded] = useState(false);

  return (
    <>
      <AppHeader
        user={user}
        mainContentId={MAIN_CONTENT_ID}
        isSideNavExpanded={isSideNavExpanded}
        onToggleSideNav={() => setIsSideNavExpanded((expanded) => !expanded)}
        onCloseSideNav={() => setIsSideNavExpanded(false)}
        onLogOut={logOut}
      />
      <Content id={MAIN_CONTENT_ID} className={styles.content}>
        <Outlet />
      </Content>
    </>
  );
};
