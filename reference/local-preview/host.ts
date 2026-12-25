import { mount } from 'svelte';
import GuidePreview from './GuidePreview.svelte';

export function start() {
  mount(GuidePreview, { target: document.getElementById('app')! });
}
