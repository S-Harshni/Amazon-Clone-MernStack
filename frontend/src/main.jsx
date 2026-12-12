import React from 'react';
import { createRoot } from 'react-dom/client';
import { HelmetProvider } from 'react-helmet-async';
import '@fontsource-variable/inter';
import '@fontsource-variable/fraunces';
import '@fontsource-variable/fraunces/wght-italic.css';
import 'react-toastify/dist/ReactToastify.css';
import './styles/tokens.css';
import './styles/app.css';
import App from './App';
import { StoreProvider } from './Store';
import { installDemoApi, isDemo } from './demoApi';

try {
  const theme = localStorage.getItem('loomline-theme');
  if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme;
} catch {
  /* storage disabled */
}

if (isDemo) installDemoApi();

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <StoreProvider>
      <HelmetProvider>
        <App />
      </HelmetProvider>
    </StoreProvider>
  </React.StrictMode>
);
