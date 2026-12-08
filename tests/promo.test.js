import test from 'node:test';
import assert from 'node:assert/strict';
import { promoStorageKey, validPromo, loadPromo } from '../src/promo.js';

test('valid promo accepts missing title and literal special characters', () => {
    assert.equal(validPromo({id:'winter',text:'Friends & family <3',code:'WINTER'}), true);
    assert.equal(validPromo({id:'winter',title:null,text:'',code:'WINTER'}), true);
    for (const bad of [null, {}, {id:'',text:'x',code:'x'}, {id:'x',text:4,code:'x'}, {id:'x',text:'x',code:''}]) {
        assert.equal(validPromo(bad), false);
    }
});

test('storage is isolated by campaign and customer', () => {
    assert.notEqual(promoStorageKey('old'), promoStorageKey('new'));
    assert.notEqual(promoStorageKey('old',4), promoStorageKey('old',5));
    assert.equal(promoStorageKey('old'), promoStorageKey('old',4));
});

test('network failure, HTTP error, malformed JSON and invalid campaign are isolated', async () => {
    const section = {hidden:true};
    const failures = [
        async () => { throw new Error('offline'); },
        async () => new Response(null,{status:500}),
        async () => new Response('not json'),
        async () => Response.json({id:'x'})
    ];
    for (const fetcher of failures) {
        assert.equal(await loadPromo(section,{fetcher}),false);
        assert.equal(section.hidden,true);
    }
});

test('homepage request uses the configured customer and no simulation parameter', async () => {
    let called = false;
    await loadPromo({hidden:true},{fetcher:async url=>{
        called = true;
        assert.equal(url.pathname,'/briefer/api/v1/promo');
        assert.equal(url.searchParams.get('customer'),'4');
        assert.deepEqual([...url.searchParams.keys()],['customer']);
        return new Response(null,{status:500});
    }});
    assert.equal(called,true);
});
