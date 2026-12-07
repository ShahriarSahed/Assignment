import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { normaliseCategory, serviceStatusText, displayValue } from '../src/format.js';

describe('serviceStatusText', () => {
    it('reports an empty API list clearly', () => {
        assert.equal(serviceStatusText({ shown: 0, total: 0 }), 'No services are available right now.');
    });

    it('reports when filters match nothing', () => {
        assert.match(serviceStatusText({ shown: 0, total: 6 }), /No services match/);
    });

    it('reports the visible count', () => {
        assert.equal(serviceStatusText({ shown: 3, total: 12 }), 'Showing 3 of 12 services.');
    });
});

describe('normaliseCategory', () => {
    it('maps tyre and brake items to existing E3 filter groups', () => {
        assert.equal(normaliseCategory({ name: 'Tyre change' }), 'tyres');
        assert.equal(normaliseCategory({ category: 'brakes' }), 'repairs');
        assert.equal(normaliseCategory({ name: 'Vehicle servicing' }), 'maintenance');
        assert.equal(normaliseCategory({ name: 'Farm vehicles' }), 'vehicles');
        assert.equal(normaliseCategory({ name: 'Farm vehicle repair' }), 'repairs');
        assert.equal(normaliseCategory({ category: 'Vehicles', name: 'Brake repair' }), 'vehicles');
    });

    it('handles missing categories without displaying null or undefined', () => {
        assert.equal(normaliseCategory({ name: 'Specialist work' }), 'other');
        assert.equal(displayValue(null), '');
        assert.equal(displayValue(undefined), '');
    });
});
