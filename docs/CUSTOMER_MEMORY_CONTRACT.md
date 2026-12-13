# Visitor and authenticated customer memory contract

Status: owner-defined architecture for a later integration increment. This
document does not add authentication, analytics, persistent visitor profiles,
new endpoints, or data collection to the current website.

## Two distinct memory models

Guest: website activity → temporary session context → contextual guidance →
expiration and purge. Guest observations must not silently become durable
customer records. Session-end cleanup requires an explicit expiration policy;
closing a browser cannot be the only cleanup mechanism for future server state.

Account holder: verified account identity → authorized customer memory → scoped
personalized guidance across visits. A returning authenticated customer can
resume a relevant shopping or support journey instead of starting over.

## Conditions enforced by the host and canonical Vault

1. **Account identity.** Bind retrieval to an authenticated account and the correct
   business/customer scope. An email address, recognized name, visitor assertion,
   or model inference is not authorization. Verify identity before retrieving or
   speaking account-specific history. Account switching, logout, and expired
   credentials invalidate active customer context.
2. **Memory scope.** Persist relevant preferences, questions, and shopping interests
   under the approved purpose. Prefer concise structured facts and provenance,
   such as compared products and a weight preference. Do not retain an unrestricted
   transcript merely because a conversation occurred. A learning observation does
   not become approved business truth.
3. **Customer control.** Explain remembered context and provide authenticated ways
   to review, clear, or disable it. Define the treatment of required business
   records separately from optional personalization. Disabling personalization
   must prevent that context from being used for subsequent guidance.

`orbs_vault_system` governs scope, retention, retrieval, and deletion policies.
A.I.M.S. preserves authorized evidence and customer memory within those policies;
it does not independently grant access or require an HTTP listener. Customer,
business, and session isolation must be verified independently.

## Append-only evidence and deletion boundary

Do not promise that append-only ledger bytes are erased by adding a retirement
event. Before persistent customer memory is released, define how customer-control
requests affect retrieval, derived indexes, caches, backups, and underlying
personal data. Record policy decisions and access revocation without keeping
unnecessary personal content. The mechanism and retention exceptions require
implementation and verification; none is introduced by this document.

## Acceptance checks before activation

- Email recognition alone cannot retrieve a customer's history.
- Cross-account and cross-customer reads fail; logout and expiry clear active context.
- Guests expire and purge without implicit durable promotion.
- Saved facts have purpose, provenance, scope, and a retention decision.
- Reviewing, clearing, and disabling remembered context have observable effects.
- Clearing optional memory does not falsely claim deletion of required records.
- Product prices, policies, and commitments remain separate governed business truth.
- Ordinary usage analytics and its policy are disclosed separately from both memory models.

The current Meet Orbot notice retains an explicit preview limitation: accounts,
cross-visit personalization, and analytics are not connected. The approved visitor
notice describes the intended experience, not completed backend functionality.
