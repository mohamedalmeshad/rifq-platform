import React from 'react';
import ReactDOM from 'react-dom/client';
import axiosClient from './api/axiosClient';
import { installAxiosQueryCache } from './cache/queryCache';
import App from './App';
import './index.css';

// Enable Stale-While-Revalidate client caching + automatic mutation/logout invalidation
installAxiosQueryCache(axiosClient);

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
