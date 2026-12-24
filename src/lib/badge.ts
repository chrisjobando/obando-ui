export type BadgeValue =
  | { count: number; dot?: never; label?: never }
  | { dot: string; count?: never; label?: never }
  | { label: string; count?: never; dot?: never };

export function badgeText(badge: BadgeValue) {
  if (badge.count === undefined) return badge.label ?? '';
  return badge.count > 99 ? '99+' : String(badge.count);
}

export function badgeName(badge: BadgeValue) {
  if (badge.dot !== undefined) return badge.dot;
  const text = badgeText(badge);
  return badge.count !== undefined && badge.count > 99 ? `${text} (${badge.count} total)` : text;
}
