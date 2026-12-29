import type { Component } from 'svelte';
import * as library from '@chrisjobando/obando-ui/svelte';

const demos = import.meta.glob<Component>('./{examples,patterns}/*.svelte', { eager: true, import: 'default' });
const sources = import.meta.glob<string>('./{examples,patterns}/*.svelte', {
  eager: true, query: '?raw', import: 'default'
});

function example(directory: 'examples' | 'patterns', name: string, keyboard: string) {
  const key = `./${directory}/${name}.svelte`;
  if (!demos[key] || !sources[key]) throw new Error(`Missing guide example: ${key}`);
  return { demo: demos[key], source: sources[key].trim(), keyboard };
}

const entries = [
  ['RecoveryAction', 'Feedback', 'Retry a rejected action or check an unconfirmed result without repeating the original request. The app supplies the outcome.', 'Enter activates the available action. While waiting, use Cancel if the app can stop the request.'],
  ['UndoAction', 'Actions', 'Offer a short undo window for a reversible change or ask for confirmation before making it. The app owns the change and its deadline.', 'Use Enter or Space to remove and undo. Escape dismisses a confirmation without removing the item.'],
  ['TooltipGroup', 'Overlays', 'Share the first hover delay within one set of related tools. After a hint opens, nearby hints fade in without another wait.', 'Tab to show a hint immediately. Escape dismisses it without moving focus.'],
  ['GestureCarousel', 'Data display', 'Drag horizontally or turn on Vertical slides to page up and down. At a scroll boundary, start a fresh gesture to change slides.', 'Focus the carousel. Use Left and Right for horizontal slides, Up and Down for vertical slides, Home or End to jump, and Escape to cancel a drag.'],
  ['InPlace', 'Overlays', 'Swap a view for a short editor in the same space. Keep draft changes separate until the user saves.', 'Open the editor with Enter. Tab through its controls. Cancel or Escape returns to the original view.'],
  ['DrillDown', 'Navigation', 'Explore a local hierarchy one level at a time. The breadcrumb shows where you are and lets you return to any ancestor.', 'Use Tab and Enter to open a row. Activate a breadcrumb to return to the corresponding level.'],
  ['Button', 'Actions', 'Reserve the filled style for the primary action. On touch, the button responds on contact but activates only on a completed tap.', 'Tab to a button. Enter or Space activates it. Disabled buttons are skipped.'],
  ['IconButton', 'Actions', 'Use an icon alone for a familiar action. Turn on Show action labels to explain the action before a tap without changing its accessible name.', 'Tab to hear the action name and show its hint. Enter or Space toggles the action. Escape dismisses the hint.'],
  ['ActionMenu', 'Actions', 'Offer a short list of related actions without giving each its own button.', 'Enter opens the list. Use Tab or ↑ and ↓ to move. Escape dismisses and returns focus.'],
  ['Dropdown', 'Overlays', 'Group related controls in a floating panel. Unlike an action menu, the panel stays open while you change options.', 'Enter or Space toggles the panel. Tab to a checkbox and press Space to toggle it. Apply closes the panel. Escape returns focus to the trigger.'],
  ['SelectableRow', 'Data display', 'Toggle a whole row without nesting interactive controls inside it.', 'Use Tab to focus the row and Space or Enter to toggle it. A checkmark indicates selection.'],
  ['SelectableCard', 'Data display', 'Select a richer option such as a book with its author. Keep all content inside the card noninteractive.', 'Tab to a card. Enter or Space chooses it. The pressed state identifies the selection.'],
  ['List', 'Data display', 'Group read-only items with a title, optional details and a short status. Use SelectableRow for choices or ReorderableList to change the order.', 'The list adds no tab stops. Tab to Show authors and press Space to change the details.'],
  ['DescriptionList', 'Data display', 'Pair each label with a value for one record. Use the default paired layout to scan across a row, or stack values below their labels.', 'Use arrow keys to switch between Paired and Stacked. The details themselves add no tab stops.'],
  ['ReorderableList', 'Data display', 'Drag a grip to lift a row, then release to set it down in a new position. The bound list updates on drop.', 'Focus a grip and press Up or Down. Escape cancels a drag. The move buttons also work with Enter or Space.'],
  ['Accordion', 'Data display', 'Reveal related sections one at a time. Opening another section closes the previous one without losing its content.', 'Tab between section buttons. Enter or Space opens or closes the focused section.'],
  ['TabGroup', 'Navigation', 'Switch between related panels without leaving the page. Each panel stays mounted so edits survive switching.', 'Tab enters the selected tab. Left and Right wrap past disabled tabs. Home and End select the first and last available tabs.'],
  ['Preview', 'Utilities', 'Click a preset or drag across the buttons and release to resize. The host keeps the app mounted and supplies the dimensions and scale.', 'Choose Mobile, Tablet or Desktop with Enter or Space. Arrow keys move focus and select the next view, wrapping at either end.'],
  ['TopNav', 'Navigation', 'Use a compact row of page links in a header. Hover gives a light preview. The underline moves only when the destination changes.', 'Tab to a link and press Enter to visit it. This example updates the preview without leaving the guide.'],
  ['Link', 'Navigation', 'Go to another page from running text, or set standalone for a link on its own line. The underline stays visible, so a link never relies on color alone.', 'Tab to a link and press Enter to follow it. This example updates the status without leaving the guide.'],
  ['LinkCard', 'Navigation', 'Open a destination from a richer summary, such as a loan with its due date. The arrow marks navigation. Use SelectableCard to make a choice instead.', 'Tab to a card and press Enter to open it. Space scrolls the page, as it does for any link.'],
  ['BottomNav', 'Navigation', 'Keep a few frequent destinations within reach on narrow screens. Pair each icon with a short label.', 'Tab between links and press Enter to select a destination. The example keeps you in the guide.'],
  ['SideNav', 'Navigation', 'Keep destinations visible beside content. Use links for URLs or command buttons for local app views.', 'Tab to the sidebar toggle and use Enter or Space to resize it. Activate a link with Enter, or a command with Enter or Space.'],
  ['NavDrawer', 'Navigation', 'Open navigation within a positioned section. Unlike a modal Drawer, the rest of the page stays available.', 'Open Menu with Enter. Tab to a destination and press Enter. Escape or Close returns focus to Menu.'],
  ['Pagination', 'Navigation', 'Choose a numbered page of results. The active page is one-based. The application supplies the results.', 'Use Tab to reach a page and Enter or Space to select it. Use the previous and next controls for larger sets.'],
  ['Stepper', 'Navigation', 'Move directly between stages in a short workflow. The highlighted step tracks the current stage, not completion.', 'Tab to a step and press Enter or Space to choose it.'],
  ['Carousel', 'Data display', 'Drag horizontally or choose a dot. The dot follows the swipe without selecting a slide until release. Nothing advances automatically.', 'Focus the slides and use Left, Right, Home or End. Escape cancels a drag. Tab to a dot and press Enter or Space to select it.'],
  ['ComparisonTable', 'Data display', 'Compare the same details across items. Put items in columns or rows, or hide values shared by every item. Headers stay visible as the table scrolls.', 'Focus the table area and use the arrow keys to scroll. Tab to a remove button and press Enter to drop an item.'],
  ['Table', 'Data display', 'Scan records by column. Sort by any heading, then switch to List to see the same series in the same order.', 'Tab to a sortable column and press Enter or Space. Activate it again to reverse the order.'],
  ['SearchField', 'Forms', 'Filter a list as you type. The count stays inside the field and the clear button returns focus to your search.', 'Type to search. Press Escape to clear the query, or Tab to Clear search and press Enter.'],
  ['Combobox', 'Forms', 'Type to narrow the suggestions and pick one without leaving the keyboard. A suggestion can include a second line when its title alone is ambiguous.', 'Use Up and Down to highlight a suggestion, Enter to pick it and Escape or Tab to dismiss without picking.'],
  ['FilterBar', 'Forms', 'Turn off Fit one row to let all ten filters wrap. Set Collapse after to keep a fixed number visible. With both limits on, the rest move into More filters as soon as either limit is reached.', 'Tab between filters and use Space to toggle them. Enter opens the menu. Escape closes it and returns focus to the trigger.'],
  ['TextField', 'Forms', 'Collect a single line of input. A specific error replaces the hint when validation fails.', 'Tab enters the field. Press Enter to submit this form and check the value.'],
  ['Textarea', 'Forms', 'Collect text that may span multiple lines. Keep instructions outside the placeholder.', 'Enter adds a line. Tab moves to the next control.'],
  ['Select', 'Forms', 'Choose one value from a fixed list. The optional selectionMotion attachment enhances supported native dropdowns. Other pickers keep their native behavior.', 'Tab to the control, use the arrow keys to choose, and Escape to dismiss the open list.'],
  ['Checkbox', 'Forms', 'Make an independent choice, or represent a partially selected set.', 'Space toggles the focused box. A dash indicates a mixed selection.'],
  ['RadioGroup', 'Forms', 'Group mutually exclusive choices under one legend. Try dragging across the theme icons and release to select one.', 'Tab enters the group. Arrow keys skip disabled choices. Escape cancels a drag.'],
  ['Switch', 'Forms', 'Tap the label or drag the thumb. A drag changes the setting only on release.', 'Tab to focus the switch. Space toggles it without submitting a form. Escape cancels a drag.'],
  ['Slider', 'Forms', 'Adjust a number within a range. The label and current value stay visible as the thumb moves.', 'Use arrow keys to change the value by one step. Home and End jump to the limits.'],
  ['Dialog', 'Overlays', 'Ask for a decision in a focused modal. Keep the dialog mounted while switching its open state. For a bottom sheet on phones, use placement="adaptive" and closeIcon as in the InPlace example.', 'Tab stays inside the open dialog. Escape or Close dismisses it and restores focus.'],
  ['Drawer', 'Overlays', 'Show supporting details without navigating away from the current view.', 'Enter opens the drawer. Tab stays inside; Escape closes it and returns focus.'],
  ['Tooltip', 'Overlays', 'Offer a short optional explanation for a labeled control. Keep essential instructions in the page itself.', 'Tab to show the tip. Press Escape to dismiss it or Tab to move away.'],
  ['Notice', 'Feedback', 'Communicate progress, results or a problem in context. Use an alert only for errors.', 'Notices are announced without moving focus. Use the state selector to try each message.'],
  ['Badge', 'Feedback', 'Show a count, a dot for new activity or a short status label. Place it beside text or on the corner of an icon.', 'Badges do not take focus. Use Tab to reach the associated control and Enter or Space to activate a button.'],
  ['Meter', 'Feedback', 'Show a measurement within known limits. Use Slider instead when people should edit the value.', 'The meter is read-only. Activate the example button to change the reading.'],
  ['Progress', 'Feedback', 'Show how much of a task is complete. Omit the value when the total is unknown. Use Meter for a measurement rather than an ongoing task.', 'Use the arrow keys to change the progress type. Press Enter or Space to run, pause, resume, cancel or replay the sample.'],
  ['Skeleton', 'Feedback', 'Reserve space for the incoming rows or show a loading message. Compare Breathing dots, Spinner and Text shimmer, then reveal the shelf.', 'Use the arrow keys to choose a loading treatment. Press Enter on Reveal shelf to show the results, or Show loading to try again.'],
  ['FeedbackCaption', 'Feedback', 'Show progress and results inside a Button. Set label to a string and phase to idle, sending, sent, complete, failed or cancelled. Choose spinner, progress or label for effect.', 'Tab to Save draft and press Enter or Space. The demo announces progress and resets automatically. Nothing is sent or stored.']
] as const;

export const groups = [
  'Inputs & actions', 'Navigation', 'Content & layout', 'Feedback & overlays'
] as const;

const groupFor = {
  Actions: groups[0],
  Forms: groups[0],
  Navigation: groups[1],
  'Data display': groups[2],
  Utilities: groups[2],
  Feedback: groups[3],
  Overlays: groups[3]
} as const;

const summaries: Partial<Record<string, string>> = {
  Button: 'Trigger an action. Reserve the filled style for the primary one.',
  GestureCarousel: 'Page through full-size slides with a drag, swipe or arrow keys.',
  ReorderableList: 'Change the order of rows by dragging a grip or with the keyboard.',
  Preview: 'Resize an example between desktop, tablet and mobile widths.',
  Link: 'Go to another page from running text or from a line of its own.',
  Carousel: 'Browse a row of items one at a time.',
  FilterBar: 'Show filters as chips that fit one row or wrap.',
  Switch: 'Turn a setting on or off right away.'
};

export const catalog = entries.map(([name, category, description, keyboard]) => {
  if (!(name in library)) throw new Error(`Missing component: ${name}`);
  return {
    name, label: name, href: `#${name}`, group: groupFor[category], category, description,
    summary: summaries[name] ?? description.split(/(?<=\.)\s/)[0],
    ...example('examples', name, keyboard)
  };
}).sort((a, b) => groups.indexOf(a.group) - groups.indexOf(b.group) || a.name.localeCompare(b.name, 'en'));

type ComponentEntry = (typeof catalog)[number];
type ComponentName = ComponentEntry['name'];
type Choice = { value: string; label: string; detail: string };
type Pattern = {
  href: string;
  label: string;
  decision: string;
  summary: string;
  prompt: string;
  choices: Choice[];
  tryIt: string;
  example: { name: string; demo: Component<{ choice: string }>; keyboard: string; source: string };
  components: ComponentName[];
};

export type GuideEntry = ComponentEntry | Pattern;

function patternExample(name: string, keyboard: string) {
  return { name, ...example('patterns', name, keyboard) };
}

export const patterns: Pattern[] = [
  {
    href: '#Patterns/undo',
    label: 'Removing an item',
    decision: 'Undo or confirm',
    summary: 'Someone removes a book they might want back. Act right away and offer undo, or ask before anything changes.',
    prompt: 'Approach',
    choices: [
      { value: 'undo', label: 'Offer undo', detail: 'If you can restore the item, act now and show the undo deadline.' },
      { value: 'confirm', label: 'Confirm first', detail: 'For a hard-to-reverse change, name the item and explain what will happen.' }
    ],
    tryIt: 'Remove a book and choose Undo. Then choose Confirm first and remove it again.',
    example: patternExample('UndoOrConfirm', 'Use Enter or Space to remove and undo. Escape dismisses a confirmation without removing the item.'),
    components: ['UndoAction', 'List', 'Notice', 'Dialog']
  },
  {
    href: '#Patterns/recovery',
    label: 'Recovering from a failure',
    decision: 'Retry or check status',
    summary: 'A request to place a hold doesn’t succeed. What you offer depends on whether you know nothing changed.',
    prompt: 'Approach',
    choices: [
      { value: 'retry', label: 'Retry', detail: 'If the service confirms nothing changed, keep the input and offer another attempt.' },
      { value: 'check', label: 'Check status', detail: 'A lost reply can hide a success. Look up the original request before sending another.' }
    ],
    tryIt: 'Place a hold with each approach. Retry adds an attempt. Check status should leave the count at one.',
    example: patternExample('RetryOrCheck', 'Enter activates the available action. While waiting, use Cancel if the app can stop the request.'),
    components: ['RecoveryAction', 'FeedbackCaption', 'Notice']
  },
  {
    href: '#Patterns/editing',
    label: 'Editing a setting',
    decision: 'Edit in place or open a dialog',
    summary: 'Someone changes the reminder for a book. Decide whether the rest of the page stays in view while they edit.',
    prompt: 'Approach',
    choices: [
      { value: 'in-place', label: 'Edit in place', detail: 'Keep a quick edit next to the item when the surrounding page helps.' },
      { value: 'dialog', label: 'Open a dialog', detail: 'For a focused task, pause the rest of the page. Return focus when the dialog closes.' }
    ],
    tryIt: 'Change the reminder and cancel. Then save a new time with each approach and notice where focus returns.',
    example: patternExample('EditInPlaceOrDialog', 'Open the editor with Enter. Tab through its controls. Cancel or Escape returns to the original view.'),
    components: ['InPlace', 'Dialog', 'Accordion', 'RadioGroup', 'Switch', 'Button']
  },
  {
    href: '#Patterns/menus',
    label: 'Sorting and filtering',
    decision: 'Action menu or dropdown',
    summary: 'A reading list can be sorted and filtered. A single command can run at once; several changes need somewhere to wait.',
    prompt: 'Approach',
    choices: [
      { value: 'menu', label: 'Action menu', detail: 'Run a single command as soon as the user chooses it, then close the menu.' },
      { value: 'dropdown', label: 'Dropdown', detail: 'Keep the panel open while the user combines filters. Apply them together or discard the draft.' }
    ],
    tryIt: 'With Action menu, sort alphabetically. With Dropdown, check Available and Favorites, then compare Escape with Apply.',
    example: patternExample('MenuOrDropdown', 'Use arrows and Enter to sort. Tab through filters, Space to check a box and Escape to discard changes.'),
    components: ['ActionMenu', 'Dropdown', 'Checkbox', 'Button', 'List']
  },
  {
    href: '#Patterns/navigation',
    label: 'Moving between sections',
    decision: 'Sidebar or drawer',
    summary: 'A reading app has a few destinations. Keep them beside the content when there’s room, or tuck them behind a menu.',
    prompt: 'Approach',
    choices: [
      { value: 'sidebar', label: 'Sidebar', detail: 'Keep frequent destinations visible when there is room beside the content.' },
      { value: 'drawer', label: 'Drawer', detail: 'On narrow screens, tuck the same links behind Menu. Keep the current destination and search.' }
    ],
    tryIt: 'Choose Favorites and search for Garden. Switch to Drawer and open Menu: the destination and search stay.',
    example: patternExample('ResponsiveNavigation', 'Tab to a destination and press Enter. In the drawer, Escape closes navigation and returns focus to Menu.'),
    components: ['SideNav', 'NavDrawer', 'SearchField', 'List', 'Notice']
  },
  {
    href: '#Patterns/list-detail',
    label: 'Responsive list and detail',
    decision: 'Summary or full record',
    summary: 'Keep one selection as the layout changes. Show a short overview or read the full record beside the list or on its own.',
    prompt: 'Detail',
    choices: [
      { value: 'summary', label: 'Summary', detail: 'Keep the detail pane compact for quick scanning.' },
      { value: 'full', label: 'Full details', detail: 'Read the longer text in a scrollable detail pane.' }
    ],
    tryIt: 'Select a note, switch between Summary and Full details, then narrow the preview. Return with Escape or Back; the note remains selected, and activating it reopens its details. At a wide layout, activate the selected note to clear the detail pane.',
    example: patternExample('ResponsiveListDetail', 'Tab or use the arrow keys to reach a record. Enter or Space opens it. On a narrow detail view, Escape returns to the selected record; activate it to reopen the details. At wide widths, activate the selected record again to clear it.'),
    components: ['SelectableRow', 'Button']
  },
  {
    href: '#Patterns/validation',
    label: 'Checking form input',
    decision: 'Validate as you type or on submit',
    summary: 'Someone names a new reading list. Decide when to point out a problem with what they typed.',
    prompt: 'Approach',
    choices: [
      { value: 'typing', label: 'As you type', detail: 'Give immediate feedback for a simple rule the user can check while editing. Leave untouched fields alone.' },
      { value: 'submit', label: 'On submit', detail: 'Let people finish before showing errors. Focus the first invalid field and keep their input.' }
    ],
    tryIt: 'Enter two characters. Switch to On submit, save the list, then correct the name.',
    example: patternExample('ValidationTiming', 'Enter submits the form and focuses an invalid field.'),
    components: ['TextField', 'Button']
  },
  {
    href: '#Patterns/states',
    label: 'Waiting for results',
    decision: 'Loading, empty or error',
    summary: 'Every search can be in progress, find nothing or fail. Each state needs its own message and a way forward.',
    prompt: 'State',
    choices: [
      { value: 'loading', label: 'Loading', detail: 'Say what is in progress and prevent a duplicate request.' },
      { value: 'empty', label: 'Empty', detail: 'Explain that the search succeeded but found nothing. Offer a way to clear it.' },
      { value: 'error', label: 'Error', detail: 'Keep the search term and offer a retry when the request fails.' }
    ],
    tryIt: 'Choose each state. From Empty, clear the search. From Error, retry.',
    example: patternExample('ListStates', 'Press Enter to search. Tab to Clear search or Retry and press Enter to recover.'),
    components: ['Notice', 'SearchField', 'List', 'Button']
  }
];

export const foundationSections = [
  { label: 'Overview', href: '#Foundations' },
  { label: 'Semantic color', href: '#foundation-colors' },
  { label: 'Typography', href: '#foundation-type' },
  { label: 'Spacing', href: '#foundation-spacing' },
  { label: 'Surfaces & depth', href: '#foundation-surfaces' },
  { label: 'Foundations in use', href: '#foundation-form' },
  { label: 'Feedback', href: '#foundation-feedback' },
  { label: 'Unavailable options', href: '#foundation-disabled' },
  { label: 'Motion timing', href: '#foundation-motion' },
  { label: 'Depth & blur', href: '#foundation-depth' },
  { label: 'Animated meter', href: '#foundation-meter' }
];
