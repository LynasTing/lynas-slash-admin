import { Icon } from '@/components/icon';

interface Props {
  /**
   * 图标的显示尺寸
   * Display size of the logo icon
   */
  size?: number | string;
}

function Logo({ size = 50 }: Props): React.ReactElement {
  return <Icon icon="local:ic-logo-badge" size={size} color="var(--colors-palette-primary-default)" />;
}

export default Logo;
