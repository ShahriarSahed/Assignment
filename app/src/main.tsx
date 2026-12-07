import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router';
import '../../style.css';
import App from './App';
import { CustomerContext } from './CustomerContext';
import { CUSTOMER_ID } from './config';

const root = document.getElementById('root');

if (!root) {
  throw new Error('The React root element was not found.');
}

createRoot(root).render(
  <StrictMode>
    <HashRouter>
      <CustomerContext value={CUSTOMER_ID}>
        <App />
      </CustomerContext>
    </HashRouter>
  </StrictMode>
);
