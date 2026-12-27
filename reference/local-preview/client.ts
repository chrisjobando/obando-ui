/// <reference types="vite/client" />
import '@chrisjobando/obando-ui/style.css';

if (import.meta.env.DEV) {
  void import('./host').then(({ start }) => start());
} else {
  const link = document.createElement('a');
  const updateLink = () => { link.href = `/guide.html${location.hash}`; };
  updateLink();
  window.addEventListener('hashchange', updateLink);
  link.textContent = 'Open standalone guide';
  link.className = 'ob-link';
  link.dataset.standalone = '';
  document.getElementById('app')!.append(link);
}
