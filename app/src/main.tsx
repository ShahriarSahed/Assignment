import { QueryClientProvider } from '@tanstack/react-query';
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { createQueryClient } from './queryClient';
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

const queryClient = createQueryClient();

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <HashRouter>
      <CustomerContext value={CUSTOMER_ID}>
        <App />
      </CustomerContext>
      </HashRouter>
      {import.meta.env.DEV && <ReactQueryDevtools initialIsOpen={false} />}
    </QueryClientProvider>
  </StrictMode>
);
