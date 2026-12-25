import React, { useState, useEffect } from 'react';
import { Dropbox } from 'components/general/dropbox';
import { IsCurrentRoute } from 'components/services/route';
import topNavElements from 'components/utils/resolver/navigation/topnav';
import { Loader } from 'components/general';
import Link from 'next/link';
import { useRouter } from 'next/router';

import { useCurrentUser } from 'components/_context/user/current-user';

import styles from './styles.module.scss';

const Navigation = ({ humberger }) => {
  let [active, setActive] = useState(null);
  const router = useRouter();

  const { currentUser, loading } = useCurrentUser();
  const visibleTopNavElements = topNavElements.filter(
    (menu) => menu.title !== 'Dashboard' || Boolean(currentUser?.id)
  );

  const handleActive = (e) => {
    setActive(e.target.innerText);
  };

  return (
    <nav className={`primary__navigation ${humberger ? 'nav-open' : ''}`}>
      <ul>
        {visibleTopNavElements.map((menu) => (
          <li key={menu.title} className={IsCurrentRoute(menu, router.pathname) ? 'active' : ''}>
            <Link href={menu.route} legacyBehavior>
              <a onClick={handleActive}>{menu.title}</a>
            </Link>
          </li>
        ))}

        {loading && (
          <li>
            <Link href={'/login'} legacyBehavior>
              <div className={styles.loadingContainer}>
                <Loader isTextBox />
              </div>
            </Link>
          </li>
        )}

        {currentUser && (
          <li>
            <Dropbox currentUser={currentUser} />
          </li>
        )}

        {!currentUser && !loading && (
          <li>
            <Link href={'/login'} legacyBehavior>
              <a className="btn btn_fill_primary">Login</a>
            </Link>
          </li>
        )}
      </ul>
    </nav>
  );
};

export default Navigation;
