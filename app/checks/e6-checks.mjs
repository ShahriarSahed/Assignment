import test from 'node:test';
import assert from 'node:assert/strict';
import { ApiError, fetchAllItems, fetchCustomer, retryAfterSeconds } from '../src/api.ts';
import { retryDelay, shouldRetry, STALE_TIME } from '../src/queryPolicy.ts';
import { createQueryClient } from '../src/queryClient.ts';
import { formatOpeningHours } from '../src/format.ts';

test('Retry-After seconds, zero, dates and fallback', () => {
  assert.equal(retryAfterSeconds('3'), 3);
  assert.equal(retryAfterSeconds('0'), 0);
  assert.equal(retryAfterSeconds(null), null);
  assert.equal(retryAfterSeconds('invalid'), null);
  assert.equal(retryAfterSeconds('Wed, 21 Oct 2015 07:28:00 GMT', Date.parse('Wed, 21 Oct 2015 07:27:57 GMT')), 3);
  assert.equal(retryDelay(0, new ApiError(429, 3)), 3000);
  assert.equal(retryDelay(1, new ApiError(503, null)), 2000);
  assert.equal(retryDelay(0, new ApiError(429, 0)), 0);
});

test('retry only 429 and 5xx, at most three retries', () => {
  for (const status of [429, 500, 503]) {
    assert.equal(shouldRetry(2, new ApiError(status, null)), true);
    assert.equal(shouldRetry(3, new ApiError(status, null)), false);
  }
  for (const status of [400, 401, 403, 404]) assert.equal(shouldRetry(0, new ApiError(status, null)), false);
  assert.equal(shouldRetry(0, new Error('invalid data')), false);
});

test('all cursor pages are cached; list to detail to list needs no additional request', async (t) => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url) => {
    calls.push(url);
    assert.equal(url.searchParams.get('customer'), '4');
    const cursor = url.searchParams.get('cursor');
    return Response.json(cursor ? {items:[{id:'later'}],next:null} : {items:[{id:'first'}],next:'next'});
  });
  const client = createQueryClient();
  try {
    assert.equal(client.getDefaultOptions().queries.staleTime, STALE_TIME);
    const options = {queryKey:['items',4],queryFn:({signal})=>fetchAllItems(4,signal)};
    const list = await client.fetchQuery(options);
    assert.equal(list.length, 2);
    assert.equal((await client.fetchQuery(options)).find(i=>i.id==='later').id,'later');
    assert.equal((await client.fetchQuery(options)).length,2);
    assert.equal(calls.length,2);
  } finally { client.clear(); }
});

test('empty list and repeated cursor protection', async (t) => {
  const mock = t.mock.method(globalThis,'fetch',async()=>Response.json({items:[],next:null}));
  assert.deepEqual(await fetchAllItems(4,new AbortController().signal),[]);
  mock.mock.mockImplementation(async()=>Response.json({items:[],next:'same'}));
  await assert.rejects(fetchAllItems(4,new AbortController().signal),/Repeated/);
});

test('QueryClient retries 429 three times then gives up, honors successful retry and does not retry 404', async (t) => {
  let calls=0;
  let status=429;
  let succeed=false;
  t.mock.method(globalThis,'fetch',async()=>{
    calls++;
    return succeed && calls===2 ? Response.json({company:'Hakola'}) : new Response(null,{status,headers:{'Retry-After':'0'}});
  });
  const client=createQueryClient();
  try {
    // fetchQuery does not retry by default unless configured; shared client policy supplies it.
    const options={queryKey:['customer',4],queryFn:({signal})=>fetchCustomer(4,signal)};
    await assert.rejects(client.fetchQuery(options),error=>error.status===429);
    assert.equal(calls,4);
    calls=0;status=404;
    await assert.rejects(client.fetchQuery(options),error=>error.status===404);
    assert.equal(calls,1);
    calls=0;status=429;succeed=true;
    assert.equal((await client.fetchQuery(options)).company,'Hakola');
    assert.equal(calls,2);
  } finally { client.clear(); }
});


test('format actual course API hours including appointment-only days', () => {
  const hours = [
    {days:'Mon–Fri', open:'07:30', close:'16:30'},
    {days:'Sat', open:null, close:null, note:'by appointment'},
    {days:'Sun', open:null, close:null, note:'Closed'},
    {days:'Unknown', open:null, close:null},
    null
  ];
  assert.deepEqual(formatOpeningHours({hours}), [
    'Mon–Fri: 07:30–16:30',
    'Sat: by appointment',
    'Sun: Closed'
  ]);
});

test('opening hours supports text, day maps and missing values', () => {
  assert.deepEqual(formatOpeningHours({hours:'By appointment'}), ['By appointment']);
  assert.deepEqual(formatOpeningHours({opening_hours:{Monday:'08:00–16:00',Tuesday:null}}), ['Monday: 08:00–16:00']);
  assert.deepEqual(formatOpeningHours({openingHours:[{text:'Call first'},'Sat: closed']}), ['Call first','Sat: closed']);
  assert.deepEqual(formatOpeningHours({}), []);
});
