import { useLocation } from 'react-router';
import type { NavListProps } from '../types';
import { NavMiniRootItem } from './nav-root-item';
import { NavMiniSubItem } from './nav-sub-item';
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/ui/hover-card';

export function NavList({ data, depth = 0 }: NavListProps): React.ReactElement | null {
  const hasChild = data.children && data.children?.length > 0;
  const location = useLocation();
  const isActive = Boolean(data.path && location.pathname.includes(data.path));

  // 隐藏的菜单不生成交互入口 / Omit interactive controls for hidden items
  if (data.hidden) return null;

  const renderRootNavItem = () => (
    <NavMiniRootItem
      key={data.title}
      path={data.path}
      title={data.title}
      caption={data.caption}
      info={data.info}
      icon={data.icon}
      auth={data.auth}
      link={data.link}
      hasChild={hasChild}
      disabled={data.disabled}
      depth={depth}
      active={isActive}
    />
  );

  const renderSubNavItem = () => (
    <NavMiniSubItem
      key={data.title}
      path={data.path}
      title={data.title}
      caption={data.caption}
      info={data.info}
      icon={data.icon}
      auth={data.auth}
      link={data.link}
      hasChild={hasChild}
      disabled={data.disabled}
      depth={depth}
      active={isActive}
    />
  );

  const renderNavItem = () => (depth === 1 ? renderRootNavItem() : renderSubNavItem());

  const renderRootItemWithHoverCard = () => (
    <HoverCard openDelay={100}>
      <HoverCardTrigger>{renderNavItem()}</HoverCardTrigger>
      <HoverCardContent side="right" sideOffset={10} className="p-1">
        {/* 按菜单层级递归展示子项 / Render nested items at the next menu depth */}
        {data.children?.map(i => (
          <NavList key={i.title} data={i} depth={depth + 1} />
        ))}
      </HoverCardContent>
    </HoverCard>
  );

  return <li className="list-none">{hasChild ? renderRootItemWithHoverCard() : renderNavItem()}</li>;
}
