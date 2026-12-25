import '@chrisjobando/obando-ui/style.css';

if (import.meta.env.DEV) {
  void import('./host').then(({ start }) => start());
} else {
  document.getElementById('app')!.textContent = 'Production app';
}
