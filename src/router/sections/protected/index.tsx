import type { AppRouteObject } from '@/router/types';
import AppLayout from '@/layout/app';
import ProtectedRouteGuard from '@/router/components/protected-route-guard';
import { protectedRoutes } from './routes';
import RootRedirect from '@/router/components/root-redirect';

export const appRoutes: AppRouteObject[] = [
  {
    element: (
      <ProtectedRouteGuard>
        <AppLayout />
      </ProtectedRouteGuard>
    ),
    children: [
      // 索引路由(默认路由)，当访问根路由时，会重定向到默认路由
      {
        index: true,
        element: <RootRedirect />
      },
      ...protectedRoutes
    ]
  }
];
