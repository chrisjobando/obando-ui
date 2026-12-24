import type { Component } from 'svelte';
import * as library from '@chrisjobando/obando-ui/svelte';

const demos = import.meta.glob<Component>('./examples/*.svelte', { eager: true, import: 'default' });
const sources = import.meta.glob<string>('./examples/*.svelte', {
  eager: true, query: '?raw', import: 'default'
});

const entries = [
  ['Button', 'Actions', 'Trigger a single action. Reserve the filled style for the primary choice.', 'Tab to a button. Enter or Space activates it. Disabled buttons are skipped.'],
  ['ActionMenu', 'Actions', 'Offer a short list of related actions without giving each its own button.', 'Enter opens the list. Use Tab or ↑ and ↓ to move. Escape dismisses and returns focus.'],
  ['SelectableRow', 'Actions', 'Toggle a whole row without nesting interactive controls inside it.', 'Use Tab to focus the row and Space or Enter to toggle it. A checkmark indicates selection.'],
  ['TextField', 'Forms', 'Collect a single line of input. A specific error replaces the hint when validation fails.', 'Tab enters the field. Press Enter to submit this form and check the value.'],
  ['Textarea', 'Forms', 'Collect text that may span multiple lines. Keep instructions outside the placeholder.', 'Enter adds a line. Tab moves to the next control.'],
  ['Select', 'Forms', 'Choose one value from a fixed list. The optional selectionMotion attachment enhances supported native dropdowns. Other pickers keep their native behavior.', 'Tab to the control, use the arrow keys to choose, and Escape to dismiss the open list.'],
  ['Checkbox', 'Forms', 'Make an independent choice, or represent a partially selected set.', 'Space toggles the focused box. A dash indicates a mixed selection.'],
  ['RadioGroup', 'Forms', 'Show mutually exclusive choices together under one visible legend.', 'Tab enters the group. Arrow keys move the selection, skipping disabled choices.'],
  ['Switch', 'Forms', 'Change a setting immediately. Keep the label stable across both states.', 'Tab to focus the switch. Space toggles it without submitting a form.'],
  ['Dialog', 'Overlays', 'Ask for a decision in a focused modal. Keep the dialog mounted while switching its open state.', 'Tab stays inside the open dialog. Escape or Close dismisses it and restores focus.'],
  ['Drawer', 'Overlays', 'Show supporting details without navigating away from the current view.', 'Enter opens the drawer. Tab stays inside; Escape closes it and returns focus.'],
  ['Notice', 'Feedback', 'Communicate progress, results or a problem in context. Use an alert only for errors.', 'Notices are announced without moving focus. Use the state selector to try each message.'],
  ['FeedbackCaption', 'Feedback', 'Show progress and results inside a Button. Set label to a string and phase to idle, sending, sent, complete, failed or cancelled. Choose spinner, progress or label for effect.', 'Tab to Save draft and press Enter or Space. The demo announces progress and resets automatically. Nothing is sent or stored.']
] as const;

export const catalog = entries.map(([name, group, description, keyboard]) => {
  const key = `./examples/${name}.svelte`;
  if (!(name in library) || !demos[key] || !sources[key]) throw new Error(`Missing ${name} example`);
  return { name, group, description, keyboard, demo: demos[key], source: sources[key].trim() };
});
