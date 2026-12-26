/// <reference types="vite/client" />
import { mount } from 'svelte';
import '../src/lib/style.css';
import './lab.css';
import './studio.css';
import './surfaces.css';
import Lab from './Lab.svelte';
import TouchPreview from './TouchPreview.svelte';

declare global {
  interface Window {
    setObandoLabTouch?: (enabled: boolean) => Promise<void>;
  }
}

const target = document.getElementById('app');
if (!target) throw new Error('The design playground needs an app element.');
if (window.self === window.top && new URLSearchParams(location.search).has('preview')) {
  mount(TouchPreview, { target, props: { setTouch: window.setObandoLabTouch } });
} else {
  mount(Lab, { target });
}
