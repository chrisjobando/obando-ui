/// <reference types="vite/client" />
import '@chrisjobando/obando-ui/style.css';

if (import.meta.env.DEV) {
  void import('./host').then(({ start }) => start());
} else {
  const link = document.createElement('a');
  link.href = '/guide.html';
  link.textContent = 'Open standalone guide';
  document.getElementById('app')!.append(link);
}
