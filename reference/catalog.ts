import type { Component } from 'svelte';
import * as library from '@chrisjobando/obando-ui/svelte';

const demos = import.meta.glob<Component>('./examples/*.svelte', { eager: true, import: 'default' });
const sources = import.meta.glob<string>('./examples/*.svelte', {
  eager: true, query: '?raw', import: 'default'
});

const entries = [
  ['RecoveryAction', 'Feedback', 'Retry a rejected action or check an unconfirmed result without repeating the original request. The app supplies the outcome.', 'Enter activates the available action. While waiting, use Cancel if the app can stop the request.'],
  ['UndoAction', 'Actions', 'Offer a short undo window for a reversible change or ask for confirmation before making it. The app owns the change and its deadline.', 'Use Enter or Space to remove and undo. Escape dismisses a confirmation without removing the item.'],
  ['TooltipGroup', 'Overlays', 'Share the first hover delay within one set of related tools. After a hint opens, nearby hints fade in without another wait.', 'Tab to show a hint immediately. Escape dismisses it without moving focus.'],
  ['GestureCarousel', 'Data display', 'Drag a slide slowly or flick it to carry the release velocity into the next slide. The first and last slides resist pulling past the edge.', 'Use the arrow keys to step through slides, Home or End to jump, and Escape to cancel a drag.'],
  ['InPlace', 'Overlays', 'Swap a view for a short editor in the same space. Keep draft changes separate until the user saves.', 'Open the editor with Enter. Tab through its controls. Cancel or Escape returns to the original view.'],
  ['DrillDown', 'Navigation', 'Explore a local hierarchy one level at a time. The breadcrumb shows where you are and lets you return to any ancestor.', 'Use Tab and Enter to open a row. Activate a breadcrumb to return to the corresponding level.'],
  ['Button', 'Actions', 'Trigger a single action. Reserve the filled style for the primary choice.', 'Tab to a button. Enter or Space activates it. Disabled buttons are skipped.'],
  ['ActionMenu', 'Actions', 'Offer a short list of related actions without giving each its own button.', 'Enter opens the list. Use Tab or ↑ and ↓ to move. Escape dismisses and returns focus.'],
  ['Dropdown', 'Overlays', 'Group related controls in a floating panel. Unlike an action menu, the panel stays open while you change options.', 'Enter or Space toggles the panel. Tab to a checkbox and press Space to toggle it. Apply closes the panel. Escape returns focus to the trigger.'],
  ['SelectableRow', 'Data display', 'Toggle a whole row without nesting interactive controls inside it.', 'Use Tab to focus the row and Space or Enter to toggle it. A checkmark indicates selection.'],
  ['SelectableCard', 'Data display', 'Select a richer option such as a book with its author. Keep all content inside the card noninteractive.', 'Tab to a card. Enter or Space chooses it. The pressed state identifies the selection.'],
  ['ReorderableList', 'Data display', 'Let readers set a priority order. Drag a grip or use the move buttons. The bound list stores the new order.', 'Focus a grip and press Up or Down. Escape cancels a drag. The move buttons also work with Enter or Space.'],
  ['Accordion', 'Data display', 'Reveal related sections one at a time. Opening another section closes the previous one without losing its content.', 'Tab between section buttons. Enter or Space opens or closes the focused section.'],
  ['TabGroup', 'Navigation', 'Switch between related panels without leaving the page. Each panel stays mounted so edits survive switching.', 'Tab enters the selected tab. Left and Right wrap past disabled tabs. Home and End select the first and last available tabs.'],
  ['Preview', 'Utilities', 'Switch between local viewport presets. The host supplies the actual unscaled dimensions and scale, and keeps the app mounted.', 'Choose Mobile, Tablet or Desktop with Enter or Space. Arrow keys move focus and select the next view, wrapping at either end.'],
  ['TopNav', 'Navigation', 'Use a compact row of page links in a header. The underline follows the current destination, not the last hover.', 'Tab to a link and press Enter to visit it. This example updates the preview without leaving the guide.'],
  ['BottomNav', 'Navigation', 'Keep a few frequent destinations within reach on narrow screens. Pair each icon with a short label.', 'Tab between links and press Enter to select a destination. The example keeps you in the guide.'],
  ['SideNav', 'Navigation', 'Keep destinations visible beside content. Use links for URLs or command buttons for local app views.', 'Tab to the sidebar toggle and use Enter or Space to resize it. Activate a link with Enter, or a command with Enter or Space.'],
  ['NavDrawer', 'Navigation', 'Open navigation within a positioned section. Unlike a modal Drawer, the rest of the page stays available.', 'Open Menu with Enter. Tab to a destination and press Enter. Escape or Close returns focus to Menu.'],
  ['Pagination', 'Navigation', 'Choose a numbered page of results. The active page is one-based. The application supplies the results.', 'Use Tab to reach a page and Enter or Space to select it. Use the previous and next controls for larger sets.'],
  ['Stepper', 'Navigation', 'Move directly between stages in a short workflow. The highlighted step tracks the current stage, not completion.', 'Tab to a step and press Enter or Space to choose it.'],
  ['Carousel', 'Data display', 'Show one slide at a time. The dots select slides without autoplay or a timer.', 'Use Tab to reach a slide control. Enter or Space displays its content.'],
  ['TextField', 'Forms', 'Collect a single line of input. A specific error replaces the hint when validation fails.', 'Tab enters the field. Press Enter to submit this form and check the value.'],
  ['Textarea', 'Forms', 'Collect text that may span multiple lines. Keep instructions outside the placeholder.', 'Enter adds a line. Tab moves to the next control.'],
  ['Select', 'Forms', 'Choose one value from a fixed list. The optional selectionMotion attachment enhances supported native dropdowns. Other pickers keep their native behavior.', 'Tab to the control, use the arrow keys to choose, and Escape to dismiss the open list.'],
  ['Checkbox', 'Forms', 'Make an independent choice, or represent a partially selected set.', 'Space toggles the focused box. A dash indicates a mixed selection.'],
  ['RadioGroup', 'Forms', 'Show mutually exclusive choices together under one visible legend.', 'Tab enters the group. Arrow keys move the selection, skipping disabled choices.'],
  ['Switch', 'Forms', 'Change a setting immediately. Keep the label stable across both states.', 'Tab to focus the switch. Space toggles it without submitting a form.'],
  ['Slider', 'Forms', 'Adjust a number within a range. The label and current value stay visible as the thumb moves.', 'Use arrow keys to change the value by one step. Home and End jump to the limits.'],
  ['Dialog', 'Overlays', 'Ask for a decision in a focused modal. Keep the dialog mounted while switching its open state. For a bottom sheet on phones, use placement="adaptive" and closeIcon as in the InPlace example.', 'Tab stays inside the open dialog. Escape or Close dismisses it and restores focus.'],
  ['Drawer', 'Overlays', 'Show supporting details without navigating away from the current view.', 'Enter opens the drawer. Tab stays inside; Escape closes it and returns focus.'],
  ['Tooltip', 'Overlays', 'Offer a short optional explanation for a labeled control. Keep essential instructions in the page itself.', 'Tab to show the tip. Press Escape to dismiss it or Tab to move away.'],
  ['Notice', 'Feedback', 'Communicate progress, results or a problem in context. Use an alert only for errors.', 'Notices are announced without moving focus. Use the state selector to try each message.'],
  ['Badge', 'Feedback', 'Show a count, a dot for new activity or a short status label. Place it beside text or on the corner of an icon.', 'Badges do not take focus. Use Tab to reach the associated control and Enter or Space to activate a button.'],
  ['Meter', 'Feedback', 'Show a measurement within known limits. Use Slider instead when people should edit the value.', 'The meter is read-only. Activate the example button to change the reading.'],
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

export const catalog = entries.map(([name, category, description, keyboard]) => {
  const key = `./examples/${name}.svelte`;
  if (!(name in library) || !demos[key] || !sources[key]) throw new Error(`Missing ${name} example`);
  return {
    name, group: groupFor[category], category, description, keyboard,
    demo: demos[key], source: sources[key].trim()
  };
}).sort((a, b) => groups.indexOf(a.group) - groups.indexOf(b.group) || a.name.localeCompare(b.name, 'en'));
