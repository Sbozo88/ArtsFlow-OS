# Trusted Backend Boundary (Stage 5)

## Request path

`Client → callable handler → canonical authorization → runtime validation → domain service → persistence/integration → immutable audit event`

Handlers translate transport concerns only. Authorization, validation, action lifecycle, idempotency, domain behavior, persistence, auditing, integrations, and secret handles are separate modules under `functions/src`.

## Canonical authorization

Every tenant command resolves the authenticated Firebase UID, requested organisation, server-readable user status, deterministic active membership, tenant role, platform role, organisation operational state, and required permission. Client-supplied roles, actor IDs, platform roles, and membership IDs are never authorization inputs.

Platform authority is accepted only from a server-issued `platform_role=super_admin` custom claim or the protected `users/{uid}.platformRole` field. A tenant role named `super_admin` is not recognized.

## Initial trusted operations

- `executeBulkImport`: revalidates up to 500 mapped scalar rows, derives tenant and audit fields server-side, creates deterministic record IDs, persists an import job, and emits a trusted audit event.
- `changeMembershipRole`: validates the target membership against the resolved organisation and changes only an allowed tenant role.

The import browser workflow remains Upload → Map → Validate → Preview. The final write is a callable request; the browser no longer batches imported records or marks an import complete.

## Privileged-operation inventory

| Operation | Current location | Risk | Backend required | Migration status |
| --- | --- | --- | --- | --- |
| Bulk import final persistence | `BulkImportWizard` → `executeBulkImport` | High: cross-tenant and mass-write impact | Yes | Migrated reference path |
| Organisation membership role change | `userInvitationService` → `changeMembershipRole` | Critical: privilege escalation | Yes | Migrated reference path |
| User invitations and acceptance | `userInvitationService` | High: identity provisioning and assigned role | Yes | Next migration |
| Membership disable/reactivate | `userInvitationService` | Critical: access control mutation | Yes | Next migration |
| Organisation provisioning/admin | onboarding and provisioning services in the web bundle | Critical: tenant creation and platform writes | Yes | Inventory only |
| Payment reversal and finance adjustments | `paymentService`, finance adjustment/reconciliation services | Critical: financial integrity | Yes | Inventory only |
| Consent-sensitive submission/override | consent and guardian portal services | High: personal/child consent | Yes | Inventory only |
| Outbound communication delivery | communication and guardian invitation services | High: external side effect and PII | Yes | Inventory only |
| Automation execution | automation execution/evaluation services | High: repeated consequential writes | Yes | Inventory only; uncontrolled execution not added |
| Small permitted CSV export | reporting UI and `bulkExportService` | Medium when current view is already authorised and complete | Conditional | May remain client-side under threshold |
| Sensitive or complete dataset export | no trusted export job yet | High: bulk PII extraction and completeness | Yes | Designed future path below |
| Authoritative audit creation | `trustedAuditEvents` via Functions | Critical: evidence integrity | Yes | Migrated for reference operations; legacy client audit remains |
| Future AI/model calls | none | Critical: secrets, data scope, uncontrolled actions | Yes | Explicitly not implemented |
| Future Knowledge Catalog ingestion | none | Critical: ingestion scope and provenance | Yes | Explicitly not implemented |

### Export threshold and future path

Client CSV generation may remain only when the records are already present in an authorised UI view, the result reports `complete: true`, no specially protected fields are included, and the record count is at most 500. A larger, high-sensitivity, cross-module, or background export must use an idempotent trusted export job that re-resolves access, queries the full tenant scope server-side, stores the result in a short-lived protected Storage path, and emits a trusted audit event before returning a signed download reference.

## Idempotency and action lifecycle

Consequential requests require an idempotency key. A key is scoped to organisation and actor and is atomically reserved before execution. Completed retries return the stored result; concurrent retries receive a conflict response.

`trustedActions` supports Draft → Proposed → Approved → Executing → Completed / Failed / Rejected with requester, approver, approval/execution timestamps, payload SHA-256, payload version, request ID, and result. The initial policy explicitly permits an already-authorized organisation administrator to self-approve the two reference operations. A later policy can require a distinct approver without changing service contracts.

## Audit and observability

`trustedAuditEvents` is server-write-only and immutable. Events include actor, organisation, operation, target, timestamp, request/correlation ID, source, safe before/after summaries, approval reference, outcome, and sanitized failure code. Structured runtime logs contain identifiers, operation, result, and duration only—never imported rows or secret values.

## Secrets and integrations

Secret handles live in `functions/src/config/secrets.ts`. Provider implementations must bind only the handles they use. Email, WhatsApp, SMS, AI/model, payments, and other external credentials must never be accepted from a callable payload or placed in Vite environment variables. No provider, AI, or Knowledge Catalog behavior is implemented in this stage.

## Known limits before production deployment

- App Check enforcement and per-actor rate limiting still need rollout policy and client registration.
- Imports are capped at 500 records per callable request; larger files need Storage-backed job payloads and resumable workers.
- Multi-batch imports are deterministic but not globally atomic. A durable worker should resume partially written jobs before this boundary is used for large production imports.
- The initial self-approval policy must be replaced with separation of duties for operations whose risk policy requires a second person.
- Existing privileged browser services outside the two reference operations remain migration work.
