import { hydrate } from 'svelte';
import HydrationHost from './HydrationHost.svelte';

export function start() {
  hydrate(HydrationHost, { target: document.getElementById('app')! });
}
