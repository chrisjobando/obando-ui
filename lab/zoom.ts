import { initialComics } from './model';

const library = [
  ...initialComics,
  { id: 'tide', title: 'High Tide', publisher: 'Northstar Press', issues: 10, unread: 3, gaps: 'None', initials: 'HT', year: '2025' },
  { id: 'ferry', title: 'The Ferry Home', publisher: 'Field Notes Comics', issues: 7, unread: 2, gaps: '#2', initials: 'FH', year: '2024' },
  { id: 'map', title: 'A Map of Rain', publisher: 'Field Notes Comics', issues: 6, unread: 0, gaps: 'None', initials: 'MR', year: '2026' },
  { id: 'radio', title: 'Winter Radio', publisher: 'Small Hours', issues: 8, unread: 5, gaps: '#5–6', initials: 'WR', year: '2025' },
  { id: 'june', title: 'North of June', publisher: 'Small Hours', issues: 9, unread: 1, gaps: 'None', initials: 'NJ', year: '2026' }
];

type Issue = { number: number; state: 'Read' | 'Unread' | 'Missing' };
export type Comic = typeof library[number] & { entries: Issue[] };

// Comic Desk counts owned issues only. Its gap label is a single issue or a contiguous range.
function issuesFor(comic: typeof library[number]): Issue[] {
  const states: Issue['state'][] = Array.from({ length: comic.issues }, (_, index) =>
    index < comic.issues - comic.unread ? 'Read' : 'Unread');
  if (comic.gaps !== 'None') {
    const [first, last = first] = comic.gaps.slice(1).split('–').map(Number);
    for (let number = first; number <= last; number++) states.splice(number - 1, 0, 'Missing');
  }
  return states.map((state, index) => ({ number: index + 1, state }));
}

export const comics: Comic[] = library.map(comic => ({ ...comic, entries: issuesFor(comic) }));
export const publishers = [...new Set(comics.map(comic => comic.publisher))].map(name => ({
  name, titles: comics.filter(comic => comic.publisher === name)
}));

export function total(titles: Comic[], field: 'issues' | 'unread') {
  return titles.reduce((sum, title) => sum + title[field], 0);
}
