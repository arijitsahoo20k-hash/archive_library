import React from 'react';
import ReactDOM from 'react-dom/client';
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import '@fontsource-variable/dm-sans';
import './styles/variables.css';
import './styles/globals.css';
import './styles/layout.css';
import './styles/components.css';
import './styles/reader.css';
import './styles/responsive.css';
import { registerSW } from 'virtual:pwa-register';
import App from './app/App.jsx';

// Updates are applied only when the user agrees (an automatic reload would kill in-flight uploads).
const updateSW = registerSW({
  onNeedRefresh() {
    window.__archiveUpdate = () => updateSW(true);
    window.dispatchEvent(new Event('archive:update'));
  }
});
ReactDOM.createRoot(document.getElementById('root')).render(<React.StrictMode><App /></React.StrictMode>);
