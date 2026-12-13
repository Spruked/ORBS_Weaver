# ORBS Weaver landing page specification

Status: implemented locally; visual and behavioral browser acceptance pending.

## Separate page navigation correction

The owner clarified that primary navigation must lead to independent documents.
The site now uses `/`, `/product.html`, `/experience.html`,
`/what-you-receive.html`, `/questions.html`, and `/start.html`, each with its own
page identity, title, purpose, H1, content, and semantic/spatial inventory. Section
fragments are used only for local skip/top links and specific guidance destinations.
This clarification supersedes the earlier single-document landing structure.
See [the route structure report](ROUTE_STRUCTURE.md) and
[machine-readable crawl evidence](ROUTE_VERIFICATION.json) for verification.

The exact current BRANDING.md canvas and action values are now applied: Deep Void
`#1A2228`, Shadow `#333333`, Teal `#008080`, Orange `#FF8C00`, Coral `#FF5722`,
White `#FFFFFF`, and Grey `#A9A9A9`. Accessible lighter teal and recovery-text
variants supplement these values. Versioned CSS URLs force the corrected styling
to be fetched on the next page load. The earlier token ratios below describe the
previous provisional palette, not a full audit of this updated design.
The proposed visual direction is recorded in [BRANDING.md](../BRANDING.md).

## Purpose and outcome

Explain the Website ORB, identify relevant business visitors, define the proposed
customer package, and demonstrate guidance to actual page content. The commercial
idea is a website that actively participates in the customer's experience.

Visitors can explore the product, identify their fit, review deliverables, understand
the build process, read common questions, and prepare a local starting brief.
The Meet Orbot section explains temporary visitor context and the intended
account-memory experience, explicitly labeling sign-in, personalization, and
analytics as unconnected in the current preview. No new retention is implemented.
Preparing or downloading that brief is not an inquiry, purchase, or installation.

## Design and authority

Preserve the existing dark presentation while applying Deep Void, Shadow, Teal,
Orange, Coral, White, and Grey. Orbot is the hero's actual autonomous presence;
one restrained static thread supports him. No network animation competes with
the body. The three cooperating identities are explained in ordinary page content:
Orb Weaver manufactures intelligence, Web Weaver constructs the website, and
Orbot is the visitor-facing presence. Logo, exact palette values other than the
owner-supplied brand teal, and production skin remain provisional.

The body uses an 80–200 px sizing policy, layout-aware placement, protected content
and controls, visitor dismissal, and reduced-motion preferences. Guidance never
automatically submits a form or completes a commercial action. Voice integration,
checkout implementation, other pages, and service integration remain later work.

## Mapping built into the page

Every authored inventory target carries `data-orb-target`, `data-orb-purpose`, and
`data-orb-description` in the HTML. The site now has 279 page-scoped targets and 15
presence zones across its six documents. Inventory includes landmarks, navigation, section headings,
content, controls, disclosures, calls to action, and initially hidden result states.

The canonical inventory is
`orbs_vault_system/site_worlds/orbs-weaver/`, with one inventory per page and a
site-wide route graph. Public projections are served from `src/page-maps/` and
`src/site-map.json`; the browser does not need a private Vault
service. `python -B scripts/build_landing_map.py` rebuilds markup metadata and
both inventories with a source hash. Live geometry, visibility, enabled state,
and obstruction checks are resolved from the DOM, never stored screen coordinates.

`window.orbWeaver.getMap()` exposes the current inventory and geometry for review.
`diagnostics()` exposes current placement, diameter, motion preference, dismissal,
and overlap findings. `getEventLog()` distinguishes emitted pings from observed
guidance results; neither establishes visitor understanding or business outcomes.

## Verification so far

- Existing dedicated preview at `http://localhost:4173/` responds HTTP 200.
- JavaScript modules pass syntax checks.
- Canonical and public map contents match, all IDs are unique, and the source
  hash matches the annotated HTML.
- Tested token pairs against their intended dark surfaces: White 18.07:1,
  Grey 8.78:1, accessible Teal 10.15:1, secondary text 7.43:1, primary button
  text 9.95:1, and Coral recovery text 7.73:1. These are token-pair checks,
  not a complete accessibility audit.
- Browser access host is unavailable. A previous native-browser attempt was
  stopped because the tool could not confidently identify the active URL.
  No desktop/mobile screenshots or live geometry acceptance are claimed.

## Browser acceptance still required

Review desktop, tablet, and mobile widths; overflow, reading order, focus, and
navigation; all guidance destinations and interrupted/failed guidance; disclosure
expansion; brief preparation/download; dismissal and re-invocation; 80–200 px
size bounds; protected-region clearance during scroll and resize; and reduced
motion. Inspect the actual hero and thread composition before freezing branding.

Retain the illustrative body until the production skin is approved. The page is
not accepted for release until these live-browser checks pass.

## Separate-route checks

`python -B scripts/check_site.py --http` passes for all six pages: HTTP 200,
distinct served documents, unique IDs per document, one H1, independent page
identity, valid primary navigation URLs, footer coverage, and matching canonical
and public source-hashed maps. All JavaScript modules pass syntax checks.
Repeating the map build is byte-for-byte stable. Cross-page guidance records a
navigation request and passes a short-lived destination to the new page; the
new page must resolve and verify it before reporting guidance success. Browser
visual/functional acceptance remains pending because the browser host is unavailable.
