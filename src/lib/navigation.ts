import type { BadgeValue } from './badge.js';

export type NavigationItem = {
  label: string;
  href: string;
  icon?: string;
  badge?: BadgeValue;
};

export type NavigationProps = {
  label: string;
  items: readonly NavigationItem[];
  current: string;
  onNavigate?: (item: NavigationItem, event: MouseEvent) => void;
};

export type NavigationCommand = {
  id: string;
  label: string;
  icon?: string;
  disabled?: boolean;
  badge?: BadgeValue;
  count?: number;
};

type SideNavLink = NavigationItem & { count?: number };

export type SideNavProps = (
  | {
      mode?: 'links';
      label: string;
      items: readonly SideNavLink[];
      current: string;
      onNavigate?: (item: SideNavLink, event: MouseEvent) => void;
    }
  | {
      mode: 'commands';
      label: string;
      items: readonly NavigationCommand[];
      current: string;
      onCommand: (item: NavigationCommand, event: MouseEvent) => void;
    }
) & { collapsed?: boolean; collapsible?: boolean };

export function isNavigationClick(event: MouseEvent) {
  return !event.defaultPrevented && event.button === 0 &&
    !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}
