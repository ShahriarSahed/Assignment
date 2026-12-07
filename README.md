# Autokorjaamo Hakola – E1 to E4 website project

## Pages and files

- `index.html` – home page
- `about.html` – about the workshop
- `listing.html` – API-backed services page with category filters, text search, pagination and customer details (E3/E4)
- `contact.html` – accessible service request form with validation and a browser-local draft (E3)
- `style.css` – shared responsive styling, light/dark colour schemes and component styles
- `script.js` – ES module that wires the listing and contact form together
- `src/config.js` – course API address, selected customer number and page size
- `src/api.js` – URL building, JSON fetching and 429 retry handling
- `src/format.js` – category and status formatting
- `src/render.js` – safe DOM rendering for API data
- `tests/` – Node.js unit tests for API helpers and formatting
- `plan.md`, `moodboard.md`, `fixes.md`, `ai-log.md` – project documentation

The site remains plain HTML, CSS and JavaScript. It uses browser ES modules directly; Vite is not required for the GitHub Pages site.

## Required setup before testing or publishing E4

This project is configured with `CUSTOMER_ID = 4`. The live course API confirms that customer 4 is **Autokorjaamo Hakola**, a car repair shop in Kauhava, so it matches this website. The API returns 9 services. Valid student customer numbers are 1–10; `0` is the lecture café.

Serve the project over HTTP when testing locally (ES modules do not reliably load from `file://`). For example:

```sh
python -m http.server 8000
```

Open `http://localhost:8000`, or use VS Code Live Server. GitHub Pages serves the files over HTTP, so the modules work there without a bundler.

## E4 behaviour

- The Services page reads workshop details from `/customer?customer=4` and service records from `/items?customer=4`. The live API smoke check verifies the customer record and follows the pagination cursor to the next page.
- It displays loading, empty, success and error states.
- HTTP 429 responses are retried only after the `Retry-After` delay, with at most three attempts in total. Other errors are not retried.
- The API's `next` cursor is passed back unchanged by the Show more button. The button is hidden when there is no next page.
- E3 category filters and text search continue to work across all records loaded so far.
- API text is inserted with `textContent`; missing values are omitted and failed images are removed.
- Service cards display the API's `price_from`, `duration_h` and `includes` fields, including correct formatting for a zero price.
- No simulation or mode parameters are added to production API requests.

## Tests

Node.js 22 or newer is recommended. Run:

```sh
npm test
```

The 14 automated tests cover URL construction, selected customer 4, missing-customer protection, HTTP error metadata, 429 retry timing and limits, non-429 handling, category mapping, listing status text, price formatting (including zero), duration and included-work formatting. GitHub Actions also checks JavaScript syntax, absence of simulation parameters and the live customer 4 API endpoints.

## E1–E3 regression checklist

- Confirm all four pages load `style.css` and `script.js`.
- Test navigation links and the published GitHub Pages site.
- Check responsive layout, colour schemes and focus indicators.
- On `listing.html`, combine each category filter with searches such as “brakes”, “tyres” and “servicing”.
- On `contact.html`, submit the empty form and test invalid email, registration, phone and past date values.
- Enter valid details and confirm the status says “Your request is ready” without claiming that an email was sent.
- Type part of a request, reload the page and confirm that the draft is restored. Test “Clear saved draft” too.
- Open the “Good to know” popover with the keyboard. Check Tab, Escape and visible focus.
- Check the browser console for JavaScript errors.
- Test at 320 px, 360 px, 768 px and 1280 px, with no horizontal scrolling at 320 px.
- Test light and dark colour schemes and validate all four HTML pages.

## Important: form and privacy

The service request is checked in the browser only. GitHub Pages does not process the form, send an email or create a booking. The workshop's IT partner must connect it to a real form-processing service before it can receive online requests.

The form draft is stored in local storage in the current browser on the current device. It is not sent to the workshop. Do not save personal details on a shared device; use “Clear saved draft” when finished.

The customer brief does not contain the business's phone number, email address, street address, opening hours, logo, photos or prices. Do not invent these details; ask the customer for them.


## E5 – React services listing

- The React + TypeScript + Vite application is in `app/`.
- The production build is written to `listing/`, beside the existing plain HTML pages.
- The Home, About and Contact pages remain plain HTML. Their Services navigation links now open `listing/`.
- The React listing uses the same course API and customer number 4 as E4, with typed API records, reusable service cards, search, category filters, pagination, loading/error/empty/data states and a `HashRouter` service detail route.
- Build locally with `cd app && npm install && npm run build`. The output is `listing/`.
- `.github/workflows/e5-pages.yml` runs the existing E1–E4 tests, checks the React TypeScript build and deploys the complete site to GitHub Pages when changes reach `main`.
- See [react.md](react.md) for the vanilla JavaScript vs React comparison and the measurements still to record.
- E5 submission: after the deployment and manual checks pass, create the `e5` tag on the verified commit. Do not tag an untested build.
