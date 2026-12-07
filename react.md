# E5 – Vanilla JavaScript and React comparison

## What changed

The E4 Services listing was rebuilt as a Vite + React + TypeScript application in `app/`. The production build is published under `listing/`. Home, About and Contact remain plain HTML/CSS/JavaScript, and the original vanilla listing remains at `listing.html` so both versions can be compared.

The React app uses typed service/customer data, reusable service cards, controlled search and category inputs, React state for API data and pagination, and a Context value for customer number 4. Routing uses `HashRouter` and the `react-router` package from the supplied `react-base-2` starter. It has a listing route, an `/item/:id` detail route and a `*` not-found route. The API effect uses an `AbortController` for cleanup; HTTP 429 responses are retried after `Retry-After`, up to three attempts.

## Feature comparison

| Area | E1–E4 vanilla version | E5 React version |
|---|---|---|
| UI updates | Select DOM elements and update nodes/text manually | Render JSX from props and state |
| Service cards | `makeServiceCard()` creates DOM nodes | `ServiceCard` renders typed props |
| Search and filters | Event listeners update the listing | Controlled inputs with `useState` |
| Pagination | Cursor variable and button listener | Cursor in React state and event handler |
| Navigation | Listing is a separate HTML page | `HashRouter` routes list, item details and 404 |
| Shared customer number | Imported configuration constant | `CustomerContext` read by the app |
| Data types | JavaScript values checked at run time | TypeScript API and prop types checked during build |

## JavaScript and build size

The vanilla version loads `script.js` and its four imported modules: `src/api.js`, `src/config.js`, `src/format.js` and `src/render.js`. Their repository file sizes are 14,487 + 2,501 + 252 + 3,462 + 5,777 = **26,479 bytes (26.48 kB)** of uncompressed JavaScript source in total. This is source-file size, not a minified or gzip build.

The final E5 GitHub Actions build (7 December 2026) completed TypeScript checking and built successfully with Vite 8.4.1. It transformed 99 modules and emitted a 269.64 kB JavaScript bundle (85.71 kB gzip) and 10.99 kB CSS bundle (3.01 kB gzip).

| Measurement | Vanilla E4 listing | React E5 listing |
|---|---:|---:|
| JavaScript bytes | 26.48 kB source across 5 modules (uncompressed) | 269.64 kB bundle (85.71 kB gzip) |
| CSS bytes | Shared `style.css` (includes the rest of the site) | 10.99 kB bundle (3.01 kB gzip) |
| Build/type-check | Plain JavaScript; root unit tests and syntax checks | TypeScript check + Vite build: passed |

These JavaScript numbers are not a perfectly like-for-like comparison: the vanilla side is the unbundled source files, whereas Vite produces an optimized React bundle. The gzip columns show the transfer size of the React output.

## Lighthouse comparison

Actual measurements on 7 December 2026 using Lighthouse 13.7.0 (mobile, navigation, simulated throttling). Both versions were rebuilt/served from the original `e5` tag on the same GitHub Actions runner. The browser precheck loaded six real API service cards on each listing. One run per version, on a local HTTP server under /Assignment/; these are lab measurements, not measurements of the current production E6 deployment.

| Lighthouse category | Vanilla E4 | React E5 |
|---|---:|---:|
| Performance | 96 | 99 |
| Accessibility | 100 | 100 |
| Best Practices | 96 | 96 |
| SEO | 90 | 100 |

Both versions lost Best Practices points because the audit server returned HTTP 404 for the automatically requested /favicon.ico. The vanilla listing also lacks a meta description. The React version scored slightly higher in performance in this particular run despite its larger bundle; one run is not sufficient to conclude that React is always faster. Both scores of 100 for accessibility describe the automated audit, not a guarantee of full accessibility.

Evidence: [GitHub Actions audit](https://github.com/ShahriarSahed/Assignment/actions/runs/47866886138), [Lighthouse JSON reports](https://github.com/ShahriarSahed/Assignment/actions/runs/47866886138/artifacts/16082075431). The public URLs are listed in README.md; the React public URL now serves E6, so using it to measure E5 would be misleading. The e5 tag itself was not changed.

## What was easier or harder

React makes each service card a component, and the list is re-rendered from state instead of manually updating several DOM elements. Controlled inputs keep the search field and filter selection in sync with the displayed services. TypeScript catches many mistakes in API data and component props before the production build. React Router also gives service detail pages URLs that can be bookmarked and reloaded on GitHub Pages when HashRouter is used.

The React version was harder to set up: it needs dependencies, TypeScript configuration and a production build. The deployment workflow must publish the generated `listing/` files, not the `app/` source or `node_modules`. The built JavaScript is also larger than the vanilla source files, so bundle size and Lighthouse results should be considered.

## Recommendation for this project

For the current small workshop website, I would keep the Home, About and Contact pages as plain HTML. They are mostly content and simple form interactions. For the Services section, React is a reasonable choice because it combines API loading, pagination, search, filters and item-detail routes in one interactive area. If the service listing were much simpler and did not need routes or expanding interactions, the vanilla implementation would be lighter and simpler to maintain.

This is a technical recommendation based on the current feature set. Review it and add your own view after completing the Lighthouse comparison.

## E5 verification checklist

- [ ] The live React listing loads and displays the course API data for customer 4.
- [ ] Loading, error, empty and data states checked in a browser.
- [ ] Search and every category filter checked.
- [ ] Pagination checked through all API pages.
- [ ] A service detail URL opens directly and still works after reload.
- [ ] An unknown route shows the 404 view.
- [ ] Home, About and Contact links work from the React listing.
- [ ] Browser Console and Network panels show no app errors or missing build assets.
- [x] Existing E1–E4 automated tests pass on the final commit.
- [x] React TypeScript/Vite production build passes on the final commit.
- [x] GitHub Pages deployment succeeds on the final commit.
- [x] Record actual Lighthouse scores for the original E5 snapshot.
- [x] Original `e5` tag verified and preserved.
- [ ] Student's personal manual review of the public website.
