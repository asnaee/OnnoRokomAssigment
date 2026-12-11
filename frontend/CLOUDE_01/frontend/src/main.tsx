import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { BranchProvider } from './context/BranchContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import './styles.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <BranchProvider>
          <App />
        </BranchProvider>
      </BrowserRouter>
    </ErrorBoundary>
  </React.StrictMode>,
);
