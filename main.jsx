import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { LOGO_URL } from './constants';
import './style.css';

const icon = document.createElement('link');
icon.rel = 'icon';
icon.href = LOGO_URL;
document.head.appendChild(icon);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
