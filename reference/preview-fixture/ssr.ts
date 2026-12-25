import { render } from 'svelte/server';
import HydrationHost from './HydrationHost.svelte';

export function html() {
  return render(HydrationHost).body;
}
