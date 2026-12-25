import React, { useEffect } from 'react';
import { useRouter } from 'next/router';
import Header from '../../shared/header';
import SideNav from '../../shared/sidenav';
import BackToTop from 'components/general/back-to-top';

import styles from './styles.module.scss';

import { CurrentUserProvider, useCurrentUser } from 'components/_context/user/current-user';

const DashboardLayoutContent = (props) => {
  const router = useRouter();
  const { currentUser, loading } = useCurrentUser();
  const requiresAuthentication = router.pathname.includes('/dashboard');

  useEffect(() => {
    if (requiresAuthentication && router.isReady && !loading && !currentUser?.id) {
      void router.replace('/');
    }
  }, [currentUser?.id, loading, requiresAuthentication, router]);

  if (requiresAuthentication && (loading || !currentUser?.id)) {
    return null;
  }

  return (
    <React.Fragment>
      <Header />
      {!props.hideSideNav && <SideNav />}
      <div
        className={`${styles.container} ${props.hideSideNav ? styles.containerWithoutSideNav : ''}`}>
        <div className={styles.container__element}>{props.children}</div>
      </div>
      <BackToTop support={false} />
    </React.Fragment>
  );
};

const DashboardLayout = (props) => (
  <CurrentUserProvider>
    <DashboardLayoutContent {...props} />
  </CurrentUserProvider>
);

export default DashboardLayout;
