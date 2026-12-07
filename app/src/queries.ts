import { use } from 'react';
import { skipToken, useQuery } from '@tanstack/react-query';
import { CustomerContext } from './CustomerContext';
import { fetchAllItems, fetchCustomer } from './api';
import { customerRecord } from './format';

export function useServices() {
  const customer = use(CustomerContext);
  return useQuery({
    queryKey: ['items', customer],
    queryFn: customer === null ? skipToken : ({ signal }) => fetchAllItems(customer, signal),
  });
}

export function useWorkshop() {
  const customer = use(CustomerContext);
  return useQuery({
    queryKey: ['customer', customer],
    queryFn: customer === null ? skipToken : async ({ signal }) => customerRecord(await fetchCustomer(customer, signal)),
  });
}
