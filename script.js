// Autokorjaamo Hakola: E3 browser interactions and E4 course API integration.
// This is an ES module; modules are deferred automatically until HTML parsing is done.

import { apiUrl, getWithRetry } from './src/api.js';
import { normaliseCategory, serviceStatusText } from './src/format.js';
import { makeServiceCard, renderCustomerDetails } from './src/render.js';
import { PAGE_SIZE } from './src/config.js';

function showStatus(element, text, { error = false } = {}) {
    if (!element) return;
    element.textContent = text;
    element.classList.toggle('is-error', error);
}

// E4 listing: fetch customer details and every page of services, while keeping
// E3's local category filters, text search and accessible result count.
function initServiceListing() {
    const serviceList = document.getElementById('service-list');
    if (!serviceList) return;

    const filterButtons = Array.from(
        document.querySelectorAll('#service-filters [data-filter]')
    );
    const searchInput = document.getElementById('service-search');
    const status = document.getElementById('service-status');
    const moreButton = document.getElementById('more');
    const customerStatus = document.getElementById('customer-status');
    const customerName = document.getElementById('customer-name');
    const customerDetails = document.getElementById('customer-details-list');
    const openingHours = document.getElementById('opening-hours-list');

    if (!searchInput || !status || !moreButton) return;

    let allItems = [];
    let totalItems = 0;
    let nextCursor = null;
    let activeFilter = 'all';
    let searchTerm = '';
    let loading = false;

    function filteredItems() {
        return allItems.filter((item) => {
            const cardCategory = normaliseCategory(item);
            const text = [
                item.name,
                item.title,
                item.description,
                item.details,
                item.summary,
                item.category?.name,
                item.category,
                item.type,
                item.price_from,
                item.duration_h,
                ...(Array.isArray(item.includes) ? item.includes : [item.includes])
            ].filter((value) => typeof value === 'string' || typeof value === 'number').join(' ').toLocaleLowerCase();

            const matchesFilter = activeFilter === 'all' || cardCategory === activeFilter;
            const matchesSearch = text.includes(searchTerm);
            return matchesFilter && matchesSearch;
        });
    }

    function renderList() {
        const visibleItems = filteredItems();
        const cards = visibleItems.map((item) => makeServiceCard(item));
        serviceList.replaceChildren(...cards);
        showStatus(status, serviceStatusText({
            shown: visibleItems.length,
            total: totalItems
        }));

        for (const button of filterButtons) {
            button.setAttribute(
                'aria-pressed',
                String(button.dataset.filter === activeFilter)
            );
        }
    }

    async function loadServices({ more = false } = {}) {
        if (loading) return;
        if (more && (nextCursor === null || nextCursor === undefined)) return;

        loading = true;
        if (!more) {
            allItems = [];
            totalItems = 0;
            nextCursor = null;
            serviceList.replaceChildren();
        }

        moreButton.hidden = !more && nextCursor === null;
        moreButton.disabled = true;
        serviceList.setAttribute('aria-busy', 'true');
        showStatus(status, more ? 'Loading more services…' : 'Loading services…');

        try {
            const url = apiUrl('/items', {
                limit: PAGE_SIZE,
                cursor: more ? nextCursor : null
            });
            const page = await getWithRetry(url, {
                onWait: (seconds) => showStatus(
                    status,
                    `The server is busy. Trying again in ${seconds} seconds…`
                )
            });

            if (!page || !Array.isArray(page.items)) {
                throw new Error('The server returned an unexpected services list.');
            }

            const validItems = page.items.filter((item) => item && typeof item === 'object');
            allItems = more ? allItems.concat(validItems) : validItems.slice();
            const parsedTotal = page.total == null ? Number.NaN : Number(page.total);
            totalItems = Number.isFinite(parsedTotal) && parsedTotal >= 0
                ? parsedTotal
                : allItems.length;
            nextCursor = page.next === null || page.next === undefined || page.next === ''
                ? null
                : page.next;

            renderList();
            moreButton.hidden = nextCursor === null;
        } catch (error) {
            console.error('Could not load services:', error);
            const message = error.message.startsWith('Set CUSTOMER_ID')
                ? error.message
                : 'The services could not be loaded. Please try again in a moment.';
            showStatus(status, message, { error: true });
            moreButton.hidden = nextCursor === null;
        } finally {
            loading = false;
            moreButton.disabled = false;
            serviceList.removeAttribute('aria-busy');
        }
    }

    for (const button of filterButtons) {
        button.addEventListener('click', () => {
            activeFilter = button.dataset.filter;
            renderList();
        });
    }

    searchInput.addEventListener('input', () => {
        searchTerm = searchInput.value.trim().toLocaleLowerCase();
        renderList();
    });

    moreButton.addEventListener('click', () => {
        loadServices({ more: true });
    });

    async function loadCustomerDetails() {
        if (!customerStatus || !customerName || !customerDetails || !openingHours) return;

        showStatus(customerStatus, 'Loading workshop details…');
        try {
            const customer = await getWithRetry(apiUrl('/customer'), {
                onWait: (seconds) => showStatus(
                    customerStatus,
                    `The server is busy. Trying again in ${seconds} seconds…`
                )
            });
            const result = renderCustomerDetails(customer, {
                name: customerName,
                details: customerDetails,
                hours: openingHours
            });

            showStatus(
                customerStatus,
                result.detailCount === 0 && result.hoursCount === 0
                    ? 'Workshop contact details and opening hours have not been provided by the API.'
                    : ''
            );
        } catch (error) {
            console.error('Could not load workshop details:', error);
            const message = error.message.startsWith('Set CUSTOMER_ID')
                ? error.message
                : 'Workshop details could not be loaded. Please try again later.';
            showStatus(customerStatus, message, { error: true });
        }
    }

    void loadCustomerDetails();
    void loadServices();
}

// Kept from E3: accessible service-request validation and browser-local drafts.
function initServiceRequestForm() {
    const form = document.getElementById('service-request-form');
    if (!form) return;

    const fields = Array.from(form.querySelectorAll('input, textarea, select'));
    const status = document.getElementById('form-status');
    const draftStatus = document.getElementById('draft-status');
    const clearDraftButton = document.getElementById('clear-draft');
    const registrationInput = document.getElementById('registration');
    const preferredDayInput = document.getElementById('preferred-day');
    const storageKey = 'hakola-service-request-draft';

    const fieldLabels = {
        'customer-name': 'Your name',
        registration: 'Vehicle registration number',
        problem: 'Service description',
        phone: 'Your phone number',
        email: 'Your email address',
        'preferred-day': 'Preferred day'
    };

    // Use the visitor's local date rather than a UTC date.
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    preferredDayInput.min = `${year}-${month}-${day}`;

    function checkRegistrationNumber() {
        const value = registrationInput.value.trim();
        if (value !== '' && /^[+0-9\s()-]+$/.test(value)) {
            registrationInput.setCustomValidity(
                'This looks like a phone number. Enter the vehicle registration number here, for example ABC-123.'
            );
        } else {
            registrationInput.setCustomValidity('');
        }
    }

    function messageFor(field) {
        const validity = field.validity;
        const label = fieldLabels[field.id] || 'This field';

        if (validity.customError) return field.validationMessage;
        if (validity.valueMissing) return `${label} is required.`;
        if (validity.typeMismatch && field.type === 'email') {
            return 'Enter an email address in the format name@example.com.';
        }
        if (validity.patternMismatch && field.id === 'registration') {
            return 'Enter a vehicle registration number, for example ABC-123.';
        }
        if (validity.patternMismatch && field.id === 'phone') {
            return 'Use 6–20 characters: digits, spaces, +, brackets or hyphens.';
        }
        if (validity.tooShort && field.id === 'problem') {
            return 'Please describe the problem in at least 10 characters.';
        }
        if (validity.rangeUnderflow && field.id === 'preferred-day') {
            return 'Choose today or a future date.';
        }
        return `Check the information in ${label.toLocaleLowerCase()}.`;
    }

    function showError(field, message) {
        const error = document.getElementById(`${field.id}-error`);
        if (error) error.textContent = message;
        field.setAttribute('aria-invalid', 'true');
    }

    function clearError(field) {
        const error = document.getElementById(`${field.id}-error`);
        if (error) error.textContent = '';
        field.removeAttribute('aria-invalid');
    }

    function validateField(field) {
        if (field.id === 'registration') checkRegistrationNumber();
        if (field.validity.valid) {
            clearError(field);
            return true;
        }
        showError(field, messageFor(field));
        return false;
    }

    function saveDraft() {
        try {
            const data = Object.fromEntries(new FormData(form));
            localStorage.setItem(storageKey, JSON.stringify(data));
            draftStatus.textContent =
                'Your draft is saved automatically in this browser on this device.';
        } catch {
            draftStatus.textContent =
                'Draft saving is unavailable in this browser. Your request has not been sent.';
        }
    }

    function restoreDraft() {
        try {
            const stored = localStorage.getItem(storageKey);
            if (!stored) {
                draftStatus.textContent =
                    'Your entries are saved automatically in this browser on this device.';
                return;
            }

            const saved = JSON.parse(stored);
            if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
                for (const [name, value] of Object.entries(saved)) {
                    const field = form.elements.namedItem(name);
                    if (field && typeof field.value === 'string') {
                        field.value = String(value);
                    }
                }
                draftStatus.textContent =
                    'Your saved draft has been restored in this browser.';
            }
        } catch {
            draftStatus.textContent =
                'The saved draft could not be read. You can enter your details again.';
        }
    }

    function removeDraft() {
        try {
            localStorage.removeItem(storageKey);
            return true;
        } catch {
            return false;
        }
    }

    restoreDraft();

    function handleFieldChange(event) {
        const field = event.target;
        if (!fields.includes(field)) return;

        if (
            field.id === 'registration' &&
            field.getAttribute('aria-invalid') === 'true'
        ) {
            checkRegistrationNumber();
        }

        if (field.getAttribute('aria-invalid') === 'true' && field.validity.valid) {
            clearError(field);
        }
        saveDraft();
    }

    form.addEventListener('input', handleFieldChange);
    form.addEventListener('change', handleFieldChange);

    form.addEventListener('submit', (event) => {
        event.preventDefault();
        let firstInvalid = null;

        for (const field of fields) {
            if (!validateField(field) && firstInvalid === null) {
                firstInvalid = field;
            }
        }

        if (firstInvalid) {
            status.textContent =
                'Please correct the highlighted fields. The first field that needs attention has been focused.';
            firstInvalid.focus();
            return;
        }

        // The form is checked locally; it does not send an email or book an appointment.
        status.textContent =
            "Your request is ready. It has not been sent. The workshop's IT partner must connect this form to the workshop's email before online requests can be received.";

        const draftRemoved = removeDraft();
        draftStatus.textContent = draftRemoved
            ? 'The saved draft has been cleared because the request is ready.'
            : 'The request is ready, but this browser could not clear the saved draft.';
    });

    clearDraftButton.addEventListener('click', () => {
        form.reset();
        for (const field of fields) {
            clearError(field);
            if (field.id === 'registration') field.setCustomValidity('');
        }
        removeDraft();
        status.textContent = 'Saved draft cleared. No request has been sent.';
        draftStatus.textContent = 'Your draft has been cleared from this browser.';
    });
}


initServiceListing();
initServiceRequestForm();
