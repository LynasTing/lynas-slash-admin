import { useAuthBootstrapStatus, useUserToken, useUserMenus } from '@/store/user';
import { LineLoading } from '@/components/loading';
import { Navigate, useLocation } from 'react-router';
import { collectMenuPaths } from '../navigation/user-menu';

export default function ProtectedRouteGuard({ children }: { children: React.ReactNode }) {
  const accessToken = useUserToken();
  const authBootstrapStatus = useAuthBootstrapStatus();
  const userMenus = useUserMenus();

  const { pathname } = useLocation();

  // 未登录或登录已过期
  if (!accessToken) {
    return <Navigate to="/auth/login" replace />;
  }

  // 用户菜单未加载完毕
  if (['idle', 'loading', 'failed'].includes(authBootstrapStatus)) {
    return <LineLoading />;
  }

  // 通过 URL 地址访问无权访问的页面
  if (pathname !== '/' && !collectMenuPaths(userMenus).includes(pathname)) {
    return <Navigate to="/error/403" replace />;
  }

  return <>{children}</>;
}
