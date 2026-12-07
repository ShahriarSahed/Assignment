import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { normaliseCategory, serviceStatusText, displayValue, formatPrice, formatDurationHours, formatIncludes } from '../src/format.js';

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
        assert.equal(normaliseCategory({ name: 'Front brake pads' }), 'repairs');
        assert.equal(normaliseCategory({ name: 'Full service' }), 'maintenance');
        assert.equal(normaliseCategory({ name: 'Inspection preparation' }), 'maintenance');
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


describe('API item formatting', () => {
    it('formats the course API starting prices, including a free price', () => {
        assert.equal(formatPrice(165), '€165.00');
        assert.equal(formatPrice(0), '€0.00');
        assert.equal(formatPrice(null), '');
    });

    it('formats hours and included work without missing-value text', () => {
        assert.equal(formatDurationHours(1.5), '1.5 h');
        assert.equal(formatDurationHours(null), '');
        assert.equal(formatIncludes(['safety check', 'parts', null]), 'safety check, parts');
        assert.equal(formatIncludes(null), '');
    });
});
