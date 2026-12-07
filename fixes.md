# Broken / fixed notes – E2 and E4

## E2 notes

### 1. Shared stylesheet

The four pages use the common `style.css` file for colour, typography, responsive layout, focus, dark mode and component styling.

### 2. Existing contact form

`contact.html` already loaded the existing `script.js` file. The script reference was retained and changed to an ES module so it can import the new source modules.

### 3. Responsive and accessibility checks

The pages retain their viewport meta tags, mobile-first layout, wrapping navigation, fluid headings, visible keyboard focus and system colour preferences.

## E4 – course API integration

### 1. Static listing replaced by API records

The E3 Services page contained hard-coded service cards. E4 requires the assigned customer's records from the course API. The page now has an initially empty list container. The script requests `/items`, renders records with DOM nodes and `textContent`, and preserves E3's category filters and text search. The API's `next` cursor is passed back unchanged when “Show more” is selected.

### 2. Customer details and request states

The page requests `/customer` and renders only the details and opening hours supplied by the API. The service list shows loading, empty, success and error messages. Missing values are omitted, and failed images are removed rather than left broken.

### 3. Rate limiting

The API helpers check `response.ok`, attach HTTP status and `Retry-After` metadata to errors, and retry only 429 responses. There are at most three attempts in total, with the supplied delay respected. Other HTTP errors are not retried.

### 4. Modules and tests

The pages load `script.js` as an ES module. API, configuration, formatting and rendering code live in separate modules. There is no bundler requirement for GitHub Pages. Automated tests are written for URL construction, retry behaviour, status text and category mapping; they still need to be executed.

### 5. Configuration still required

The assigned customer number was not present in the repository or uploaded starter files. `src/config.js` leaves `CUSTOMER_ID` unset intentionally, preventing requests from accidentally loading another customer's data. Set it to the number on your own assignment brief before running the live API checks or publishing the E4 version.

### 6. Tests performed

Automated tests are included in `tests/`, but they have not yet been executed in a Node.js environment. Run `npm test` after configuring the customer number. Real API and manual browser checks also remain to be completed.
