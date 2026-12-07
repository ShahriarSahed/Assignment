import { createContext } from 'react';

// Shared course customer number. null means the provider is missing.
export const CustomerContext = createContext<number | null>(null);
