import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { BranchProvider } from './context/BranchContext';
import App from './App';
import './styles.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <BranchProvider>
        <App />
      </BranchProvider>
    </BrowserRouter>
  </React.StrictMode>
);
