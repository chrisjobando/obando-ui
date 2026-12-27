/// <reference types="vite/client" />
import { mount, type Component } from 'svelte';
import '../src/lib/style.css';
import '../reference/reference.css';

// Experiments live in the git-ignored Playground.local.svelte. Without one, show the committed template.
const experiment = import.meta.glob<{ default: Component }>('./Playground.local.svelte');
const load = experiment['./Playground.local.svelte'] ?? (() => import('./Template.svelte'));
const { default: Playground } = await load();
mount(Playground, { target: document.getElementById('app')! });
