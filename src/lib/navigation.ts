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

export function isNavigationClick(event: MouseEvent) {
  return !event.defaultPrevented && event.button === 0 &&
    !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}
