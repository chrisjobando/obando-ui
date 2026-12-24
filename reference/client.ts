/// <reference types="vite/client" />
import { mount } from 'svelte';
import '@chrisjobando/obando-ui/style.css';
import '@chrisjobando/obando-ui/refined.css';
import './reference.css';
import Reference from './Reference.svelte';

mount(Reference, { target: document.getElementById('app')! });
