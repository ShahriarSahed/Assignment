# E5 – Vanilla JavaScript and React comparison

## What changed

The Services listing was rebuilt as a Vite + React + TypeScript application in `app/`. It is published at `listing/` beside the existing plain HTML pages. The home, about and contact pages remain plain HTML/CSS/JavaScript.

The React version uses typed service and customer data, reusable service-card components, controlled search/filter inputs, React state for API data and pagination, and React Router's `HashRouter` for service detail URLs that work on GitHub Pages.

## Comparison

| Area | E1–E4 vanilla version | E5 React version |
|---|---|---|
| UI updates | Query DOM elements and update text/children manually | Render from component props and state |
| Service cards | `makeServiceCard()` creates DOM nodes | `ServiceCard` returns JSX |
| Search and filters | Event listeners and manual re-render function | Controlled inputs and `useState` |
| Pagination | Cursor variable and button event listener | Cursor state and a React event handler |
| Navigation | Separate HTML page | Client-side routes with `HashRouter` |
| Types | Runtime JavaScript checks | TypeScript types checked during build |

## Measurements

The source-line counts below were counted from the committed implementation files (including blank lines). The vanilla count includes the listing portion of `script.js` (192 lines) plus `src/api.js` (80), `src/format.js` (98) and `src/render.js` (158), for 528 lines total. The React count includes `app/src/App.tsx` (200), `ServiceCard.tsx` (48), `api.ts` (49), `format.ts` (97) and `types.ts` (57), for 451 lines total. These counts exclude the shared stylesheet and the React-specific stylesheet. Record the production bundle sizes after the CI build; do not estimate them:

- Vanilla listing implementation: count lines in `script.js`, `src/api.js`, `src/format.js` and `src/render.js` that are used by the listing.
- React implementation: count lines in `app/src/`.
- Production bundle: run `cd app && npm install && npm run build`, then record the generated JavaScript and CSS file sizes in `listing/assets/`.
- Build result: record the terminal's TypeScript/build success or errors.
- Browser performance: if comparing load times, use the same browser, network and cache conditions for both versions and report the method.

| Measurement | Vanilla | React |
|---|---:|---:|
| Source lines (implementation files, blank lines included) | 528 | 451 |
| Production JS bundle | Browser loads separate JS modules | Record from `listing/assets/` after a successful build |
| Type-check/build | JavaScript syntax and tests | TypeScript check + Vite build |

## Trade-offs

React keeps the interface consistent with state and makes the service card reusable. TypeScript catches many shape and nullability mistakes before publishing. The trade-off is an extra build step, dependencies and a larger JavaScript bundle than a small plain page. The existing plain pages remain simpler and do not need React.

## Testing still to record

- [ ] `npm run build` succeeds in `app/`.
- [ ] Loading, error, empty and data states checked.
- [ ] Search and all category filters checked.
- [ ] Pagination checked through all API pages.
- [ ] Service detail route and not-found route checked after refresh.
- [ ] Home, About and Contact links work from the React listing.
- [ ] Existing E1–E4 tests still pass.
- [ ] GitHub Pages deployment and the `e5` tag checked.
