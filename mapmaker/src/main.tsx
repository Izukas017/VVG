/// <reference types="vite/client" />
import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import './styles/theme.css';
import { warmUpAssets } from './engine/warmup';

// Dentro de VVG no se registra el service worker de la versión independiente.

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

warmUpAssets();
