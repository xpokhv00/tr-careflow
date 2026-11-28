import { useState } from 'react';
import { Outlet } from 'react-router';
import { useAuth } from '../../features/Auth/AuthProvider';
import { AppHeader } from './AppHeader';
import styles from './AppShell.module.css';
import { AppSideNav } from './AppSideNav';

export const AppShell: React.FC = () => {
  const { user, logOut } = useAuth();
  const [isSideNavExpanded, setIsSideNavExpanded] = useState(false);

  return (
    <div className={styles.shell}>
      <AppHeader
        user={user}
        isSideNavExpanded={isSideNavExpanded}
        onToggleSideNav={() => setIsSideNavExpanded((expanded) => !expanded)}
        onLogOut={logOut}
      />
      <div className={styles.body}>
        <AppSideNav
          isExpanded={isSideNavExpanded}
          onNavigate={() => setIsSideNavExpanded(false)}
        />
        <main className={styles.content}>
          <Outlet />
        </main>
      </div>
    </div>
  );
};
