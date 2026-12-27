/// <reference types="vite/client" />
import { mount } from 'svelte';
import '../src/lib/style.css';
import Host from './Host.svelte';

mount(Host, { target: document.getElementById('app')! });
