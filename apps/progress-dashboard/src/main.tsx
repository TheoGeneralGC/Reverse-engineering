import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import './index.css';
import App from './App';

const saved = localStorage.getItem('re-dashboard-theme');
if (saved === 'dark' || (!saved && matchMedia('(prefers-color-scheme: dark)').matches)) document.documentElement.classList.add('dark');
createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>);
