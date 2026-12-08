# AI use log

## E1 – Autokorjaamo Hakola website

- **Tool used:** ChatGPT.
- **Purpose:** Help understand the assignment and prepare a first draft of the four HTML pages, the client-side form checks, and the project plan.
- **Materials supplied:** The Autokorjaamo Hakola customer brief and Lecture 2 slides about Git, GitHub, HTML elements and E1 requirements.
- **AI assistance:** Suggested the page structure, navigation links, page text and JavaScript checks for the vehicle registration number and preferred date.
- **Student review and changes:** Review the E1 material and add the changes you personally make to the generated code here.
- **Testing:** Record the date and results after you validate all four published pages, test all navigation links, and test the form fields.

## E2 – CSS and responsive design

- **Tool used:** ChatGPT.
- **Purpose:** Help implement the E2 styling and responsive-design requirements.
- **Materials supplied:** Lecture 3, “Why CSS exists, and how it works”, and Lecture 4, “Layout and responsive design”.
- **AI assistance:** Prepared a shared stylesheet, a responsive layout, light/dark colour tokens, focus and preference rules, and drafts of moodboard.md and fixes.md. Helped complete the three-site review section in plan.md.
- **Existing code checked:** The four pages already included viewport meta tags, and contact.html already referenced the existing script.js file. These were kept; there was no script filename correction needed in this repository.
- **Student review and changes:** Read the CSS and documentation, test the site at different widths and in both colour schemes, and add your own design or code changes here.
- **Testing:** Add the actual date and results after you run the HTML validator, test the four pages, test the contact form, and check the published site.

## E3 – JavaScript, forms, local storage and popover

- **Tool used:** ChatGPT.
- **Materials supplied:** Lecture 5, “JavaScript in the browser”, and Lecture 6, “Forms, saving data and popovers”.
- **AI assistance:** Added a service-category filter, text search and live result count to listing.html; added accessible custom form errors, aria-describedby, focus on the first invalid field and a live status message to contact.html; added browser-local draft save, restore and clear behaviour using localStorage and JSON; added a native HTML popover menu; and extended the shared script.js and style.css.
- **Technical choices:** The same script.js is loaded with defer on all four pages. No JavaScript framework or external library was added. The form says “Your request is ready” but does not claim to send an email or create a booking because GitHub Pages has no form-processing server.
- **Privacy note:** The request draft is saved in the current browser on the current device. The page warns visitors not to save personal details on a shared device and provides a clear-draft button.
- **Student review:** Read the JavaScript and HTML, confirm that the behaviour matches the workshop brief, and record any changes you personally make.
- **Testing status:** E3 browser, keyboard, screen-reader and live-site checks are still pending. Do not mark E3 fully tested until you complete the checklist in the README and check the published site.

## E4 – course API, loading states and pagination

- **Tool used:** ChatGPT.
- **Materials supplied:** Lecture 7, “Talking to a server: fetch, promises and the course API”, Lecture 8, “One file becomes many: modules, npm, Vite and testing”, and the js-base-4.zip starter project.
- **AI assistance:** Helped replace the hard-coded Services cards with course API rendering; separated API, configuration, formatting and rendering helpers into ES modules; added customer details, loading/empty/error states, 429 retry handling, cursor pagination, and retained the E3 search and category filters. Added Node unit tests for URL building, HTTP error metadata, retry handling, category mapping, listing status, starting-price formatting, durations and included work.
- **Technical choices:** The site remains plain HTML, CSS and JavaScript for GitHub Pages. API content is rendered with textContent, optional values are omitted, and images are removed if loading fails. The contact form remains a local browser-side check and does not claim to send a request.
- **Configuration:** No personal customer number was provided. At the student's request, CUSTOMER_ID was set to 4. A live API query confirmed that customer 4 is Autokorjaamo Hakola, a car repair shop in Kauhava, matching the existing project. The API returns 9 services.
- **Testing:** GitHub Actions ran the automated test suite successfully (14 tests), checked JavaScript syntax and ensured no mode= or simulate= parameters remain in runtime code. A live API smoke test confirmed customer 4, six first-page items, the next cursor and the remaining page. Manual browser testing and the E4 checker on the published e4 tag remain to be completed.
- **Student review:** Read the new API and rendering modules, confirm the customer details look correct, run the E4 checker against the published page, and record actual browser and live-site test results here before submitting.

## E5 – React services listing

- **Tool used:** ChatGPT.
- **Materials supplied:** Lecture 9, “Components React and TypeScript”; Lecture 10, “State, routes and publishing a React app”; the supplied react-base-1.zip and react-base-2.zip starter projects; and the existing E1–E4 repository.
- **AI assistance:** Reviewed the existing E5 draft in the repository against the lecture checklist and starter instructions. Helped organize the Vite + React + TypeScript services listing in app/, define typed API/customer data and typed component props, add a reusable ServiceCard, use controlled search and category filters, share the customer number with React Context, use HashRouter routes for the listing, service detail and 404 views, and make API effects cancellable. Improved direct loading of service-detail routes that point to records on later cursor pages, and fixed the initial error retry action.
- **Technical choices:** The router package and imports use react-router (not react-router-dom), as required by react-base-2. The React app keeps customer number 4 and the existing course API. The Vite build outputs the app to listing/. The GitHub Actions workflow runs the E1–E4 tests, checks TypeScript/build and assembles a clean _site folder without app source files or node_modules before Pages publishing.
- **Documentation:** README.md explains how to build and deploy E5. react.md compares the vanilla and React implementations, records the vanilla source-file size, and provides a place to record final React bundle and Lighthouse measurements. No Lighthouse scores have been invented.
- **Automated testing:** PR #3 passed both the E5 verification workflow and the separate E4 regression workflow. After merge, the main-branch E5 workflow run #32 completed successfully: the 14 root unit tests passed, JavaScript syntax and the router/no-any checks passed, the TypeScript/Vite build passed (Vite 8.4.1, 99 modules), and the clean Pages deployment succeeded. The E4 main-branch workflow run #52 also succeeded, including the live course API checks for customer 4. The deployed Pages artifact was 116,688 bytes and contained the existing plain pages plus compiled listing/ assets, not the app/ source or node_modules.
- **Student review and manual testing still required:** Browser interaction tests on the deployed pages and Lighthouse comparison have not been performed in this work session. Open the deployed vanilla and React listings in a browser. Test loading, data, empty and error states; every search/filter; all pagination pages; item-detail URLs including reload; the 404 route; navigation to the plain pages; browser Console/Network; and the E1–E4 regression checklist. Run Lighthouse on both listings using the same mode and enter actual scores in react.md. The e5 tag has not yet been created; after completing the manual checks, tag the exact final commit as e5. Add only changes and personal review that the student actually completed.

## E6 – TanStack Query and peer usability

- **Tool used:** ChatGPT. Materials: Lecture 11 (TanStack Query), Lecture 12 (usability testing), react-base-3.zip and the existing E5 project.
- Replaced hand-written fetch effects and server-data state with TanStack Query v5 object syntax, a shared client, customer-specific query keys, 60-second staleTime and development-only Devtools. No old react-query imports, positional useQuery, cacheTime, or query callbacks. Kept fetch and AbortSignal; ApiError carries HTTP status and Retry-After. Retry is delegated to the library, not nested in the API function.
- Chose complete cursor traversal for the small workshop, preserving Show more and ensuring detail links/search can find later-page items. Added automated mock API/cache/retry checks and integrated them with the existing E5 workflow. See e6.md for manual checks; no browser results or peer findings have been invented.
- Peer reports must be based on the student's actual Moodle-assigned sites, not the example in the lecture. The provided template is not a completed report.

### E6 follow-up

- ChatGPT reran the GitHub workflows and performed a separate Chromium audit with controlled API data (12 passed). The API smoke test confirmed nine real services. The audit exposed a mismatch in the opening-hours schema, corrected in `formatOpeningHours` with new automated tests. Also exposed service details already present in the API (price, duration, included work) rather than suggesting no information is available when only a description is missing. No peer observations have been fabricated.

- Follow-up verification: 14 legacy and 7 E6 unit tests passed, TypeScript/Vite build passed, 12 Chromium scenarios passed using controlled responses, the live API smoke check passed and Pages deployment succeeded. Measured actual Lighthouse mobile scores using the original E5 tag (not E6): vanilla 96/100/96/90 and React 99/100/96/100 for Performance/Accessibility/Best Practices/SEO. Raw reports show an automatic favicon 404 on the local audit server, and a missing vanilla meta description. Results and links are in react.md and e6.md. The original tags were not changed. The student must complete the three peer observations/reports personally.

## Live task – homepage campaign (8 December 2026)

- **Tool used:** ChatGPT (AI explicitly permitted by the live-task projector slides). Reviewed the seven acceptance criteria and existing homepage, CSS and course API configuration.
- Added a homepage-only plain JavaScript module and hidden campaign section. Fetches the promo endpoint using the existing customer 4 configuration. Renders API text with textContent, omits missing/blank titles, reveals the code with a real button, sets data-id/data-revealed, and remembers the reveal in localStorage per customer and campaign ID. Failed requests, malformed responses and unavailable storage are isolated from the rest of the homepage. No simulation parameters are used by runtime code. The React and vanilla listings and all previous tags are left unchanged.
- **Verification (8 December 2026):** 18 root unit tests (14 previous + 4 campaign), 7 E6 tests and the TypeScript/Vite production build all passed. E4's real customer/items API check passed. All 10 Chromium browser scenarios passed, including exact special characters, no heading for a missing/blank title, keyboard reveal, reload persistence, a different ID, HTTP 500, network/malformed response, blocked localStorage and mobile widths. The real promo endpoint returned IDs car-repair-winter-26 and car-repair-spring-27 for the normal and new-campaign requests; the failure simulation returned 500. Both real payloads were tested in the homepage via browser interception. [Browser evidence](https://github.com/ShahriarSahed/Assignment/actions/runs/48022275753), [regression evidence](https://github.com/ShahriarSahed/Assignment/actions/runs/48022275771). No production simulation parameters remain. The first two Pages deployments failed to retrieve their freshly uploaded artifact, so added a bounded wait for visibility before deployment. This change does not affect the listings. The student must create and push the live tag within the teacher's deadline; do not move earlier tags.
