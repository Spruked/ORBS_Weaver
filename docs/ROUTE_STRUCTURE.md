# Website route structure and scan discoverability

Verification date: November 2, 2026. Local base: `http://localhost:4173`.

## Final implemented inventory

| Page | URL | Meaningful content | Mapped targets |
| --- | --- | --- | --- |
| Home | `/` | Value proposition, Orbot introduction, memory explanation, page choices | 56 |
| Product | `/product.html` | Product definition, cooperating systems, business fit, build process | 75 |
| Experience | `/experience.html` | Visitor-selected pointer/ping journeys to actual destinations | 33 |
| What you receive | `/what-you-receive.html` | Customer package, site intelligence, mapping, acceptance scope | 41 |
| Questions | `/questions.html` | Accessible product and scope answers | 38 |
| Start | `/start.html` | Local starting-brief preparation and download | 36 |

These are six independent HTML files served directly, not aliases for one page
or fragment-only navigation. Existing content was reorganized by visitor task;
no pricing, contact, account, checkout, or other artificial placeholder page was
created to increase crawl count. The owner's seven example routes remain proposals.

The hero and Meet Orbot explanation remain Home sections. Business fit and process
remain Product sections. Individual answers remain Questions disclosures. Those
content groups do not require separate pages solely to produce more URLs.

## Verification

Executed `python -B scripts/check_site.py --http --report` against port 4173:

- All six routes return HTTP 200 and match their respective on-disk HTML.
- Each route supports an independent repeat request, proving direct-load/reload
  server support without first visiting Home or running a client-side router.
- Each document has a distinct page identity, title, one H1, substantial static
  content, the mandatory footer, and valid local anchors.
- Primary navigation uses discoverable links to real document paths.
- A crawler starting at `/` discovers all six documents by following ordinary
  HTML anchors. It executes no JavaScript and does not rely on the sitemap.
- Each page's canonical and public map agrees with its source hash. All 279
  page-scoped targets retain the correct route and page identity. Cross-page
  guidance destinations resolve through the site graph.
- JavaScript syntax checks pass for main.js, page-map.js, and orb-runtime.js.

Machine-readable evidence is in [ROUTE_VERIFICATION.json](ROUTE_VERIFICATION.json).
Site page definitions are in `src/page-definitions.json`; the discoverable sitemap
is `sitemap.xml`. Maps are compiled by `scripts/build_landing_map.py`.

## Remaining verification

The browser access host remains unavailable, so actual browser refresh clicks,
desktop/mobile rendering, live spatial clearance, and cross-page pointer behavior
are not claimed as visually verified. Direct HTTP reload support is verified.
The complete Orb Weaver manufacturing scanner is not connected to this slice;
the static crawl proves route discoverability, not full scanner acceptance.

The [customer memory contract](CUSTOMER_MEMORY_CONTRACT.md) records the approved
guest-versus-authenticated-account boundary. It does not introduce data retention,
authentication, analytics, or new backend services during this routing correction.
