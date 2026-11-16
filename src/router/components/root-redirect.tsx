import { Navigate } from 'react-router';
import { useUserMenus } from '@/store/user';
import { findFirstAccessibleMenu } from '@/router/navigation/user-menu';
import { GLOBAL_CONFIG } from '@/config/global';

export default function RootRedirect() {
  const userMenus = useUserMenus();
  const path = findFirstAccessibleMenu(userMenus);

  return <Navigate to={path ?? GLOBAL_CONFIG.defaultRoute} replace />;
}
