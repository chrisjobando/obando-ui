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
  onnavigate?: (item: NavigationItem, event: MouseEvent) => void;
  /** @deprecated Use `onnavigate`. */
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

export type SideNavLink = NavigationItem & { count?: number };

type CommandHandler = (item: NavigationCommand, event: MouseEvent) => void;

export type SideNavProps = (
  | {
      mode?: 'links';
      label: string;
      items: readonly SideNavLink[];
      current: string;
      onnavigate?: (item: SideNavLink, event: MouseEvent) => void;
      /** @deprecated Use `onnavigate`. */
      onNavigate?: (item: SideNavLink, event: MouseEvent) => void;
    }
  | ({
      mode: 'commands';
      label: string;
      items: readonly NavigationCommand[];
      current: string;
    } & (
      | { oncommand: CommandHandler; /** @deprecated Use `oncommand`. */ onCommand?: CommandHandler }
      | { oncommand?: CommandHandler; /** @deprecated Use `oncommand`. */ onCommand: CommandHandler }
    ))
) & { collapsed?: boolean; collapsible?: boolean };

export function isNavigationClick(event: MouseEvent) {
  return !event.defaultPrevented && event.button === 0 &&
    !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}
