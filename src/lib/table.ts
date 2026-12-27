import type { Snippet } from 'svelte';

export type TableColumn<Item, Key extends keyof Item & string = keyof Item & string> = {
  key: Key;
  label: string;
  numeric?: boolean;
  cell?: Snippet<[Item]>;
};

export type TableSort<Key extends string = string> = { key: Key; direction: 'ascending' | 'descending' };

export type ComparisonField<Item> = {
  label: string;
  value: (item: Item) => string | number;
  /** Render a custom cell while comparing the underlying value. */
  cell?: Snippet<[Item]>;
};
