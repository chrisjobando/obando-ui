import { mount } from 'svelte';
import PreviewHost from './PreviewHost.svelte';

export function start() {
  mount(PreviewHost, { target: document.getElementById('app')! });
}
