import { Collapsible, CollapsibleTrigger } from '@/ui/collapsible';
import { useLocation } from 'react-router';
import { useState } from 'react';
import type { NavListProps } from '../types';
import { NavVerticalItem } from './nav-item';
import { NavMotionCollapsibleContent } from './nav-motion-collapsible-content';

export function NavVerticalList({ data, depth = 1 }: NavListProps): React.ReactElement | null {
  const location = useLocation();
  // 当前菜单是否激活 / Check if the current route matches this nav item
  const isActive = Boolean(data.path && location.pathname.includes(data.path));
  // 当前菜单是否展开 / Whether the current navigation item is open
  const [open, setOpen] = useState(isActive);
  // 是否有子菜单 / Whether the current navigation item has children
  const hasChild = data.children && data.children.length > 0;

  /**
   * 垂直导航项菜单点击事件
   */
  const handleVerticalItemClick = () => {
    // 仅分组项可以展开 / Only groups can expand
    if (hasChild) setOpen(!open);
  };

  // 隐藏菜单 / Hide menu
  if (data.hidden) return null;

  return (
    <Collapsible open={open} onOpenChange={setOpen} data-nav-type="list">
      <CollapsibleTrigger className="w-full">
        <NavVerticalItem
          // data
          title={data.title}
          path={data.path}
          icon={data.icon}
          info={data.info}
          caption={data.caption}
          auth={data.auth}
          link={data.link}
          // state
          open={open}
          active={isActive}
          disabled={data.disabled}
          // options
          hasChild={hasChild}
          depth={depth}
          // event
          onClick={handleVerticalItemClick}
        />
      </CollapsibleTrigger>
      {hasChild && (
        <NavMotionCollapsibleContent open={open}>
          <div className="mt-1 ml-4 flex flex-col gap-1">
            {/* 按菜单层级递归展示子项 / Render nested items at the next menu depth */}
            {data.children?.map(i => (
              <NavVerticalList key={i.title} data={i} depth={depth + 1} />
            ))}
          </div>
        </NavMotionCollapsibleContent>
      )}
    </Collapsible>
  );
}
