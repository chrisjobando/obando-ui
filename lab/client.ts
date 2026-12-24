/// <reference types="vite/client" />
import { mount } from 'svelte';
import '../src/lib/style.css';
import './lab.css';
import './studio.css';
import './surfaces.css';
import Lab from './Lab.svelte';
import '../src/lib/refined.css';

const target = document.getElementById('app');
if (!target) throw new Error('The design playground needs an app element.');
mount(Lab, { target });
