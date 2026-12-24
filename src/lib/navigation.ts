export type NavigationItem = {
  label: string;
  href: string;
  icon?: string;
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
};

export type SideNavProps = (
  | (NavigationProps & { mode?: 'links' })
  | {
      mode: 'commands';
      label: string;
      items: readonly NavigationCommand[];
      current: string;
      onCommand: (item: NavigationCommand, event: MouseEvent) => void;
    }
) & { collapsed?: boolean };

export function isNavigationClick(event: MouseEvent) {
  return !event.defaultPrevented && event.button === 0 &&
    !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}
