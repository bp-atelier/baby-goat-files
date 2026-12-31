import '@fontsource/nunito/latin-400.css';
import '@fontsource/nunito/latin-700.css';
import '@fontsource/nunito/latin-800.css';
import './styles/tokens.css';
import './styles/app.css';

import { render } from 'preact';
import { App } from './App.tsx';

render(<App />, document.getElementById('app')!);

// Register offline-first Service Worker scoped to /baby-goat-files/
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL })
      .catch(() => {
        // Ignore registration errors in restricted preview contexts
      });
  });
}
