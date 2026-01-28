import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

// Register Service Worker with origin-awareness for sandbox environments
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    // Only attempt registration if the origin matches or we are in a safe context
    // In preview environments, relative paths are safer than absolute ones
    navigator.serviceWorker.register('sw.js', { scope: './' })
      .then(reg => {
        console.log('Chronos Registry Active (SW):', reg.scope);
      })
      .catch(err => {
        // Log the delay but don't break the app flow
        console.info('ServiceWorker protocol deferred (expected in sandbox environments):', err.message);
      });
  });
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);