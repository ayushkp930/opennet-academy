import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { OpenNetProvider } from './context/OpenNetContext.jsx';
import App from './App.jsx';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <OpenNetProvider>
      <App />
    </OpenNetProvider>
  </StrictMode>,
);
