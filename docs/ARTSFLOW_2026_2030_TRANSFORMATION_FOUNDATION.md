# ArtsFlow OS 2026–2030 Transformation Foundation

Status: architecture assessment and implementation proposal  
Date: 2026-09-11  
Decision required: approve the NOW work before implementation

## Goal

Evolve ArtsFlow OS incrementally from a transactional system of record into a governed system of knowledge, intelligence, and action. Preserve the existing domain architecture and make security, provenance, and auditability foundational rather than adding AI directly to UI components.

The operating loop remains:

`RECORD → UNDERSTAND → DECIDE → ACT → LEARN → IMPROVE`

## Current state

### Architecture map

```text
React routes and layouts
  └─ authentication, active organisation, entitlements
      └─ feature hooks
          └─ domain services
              ├─ permission and tenant services
              ├─ audit service
              └─ repositories
                  ├─ Cloud Firestore
                  └─ Cloud Storage

Operational records
  ├─ analytics and operational alerts
  ├─ automation evaluation and actions
  ├─ communications and documents
  └─ dashboards, staff and guardian experiences
```

The repository already follows much of the intended `Type → Repository → Service → Hook → UI → Rules → Index → Audit` discipline. It contains broad operational coverage across learners, guardians, staff, programmes, groups, enrolments, sessions, attendance, assessments, events, consent, transport, finance, communications, documents, analytics, automation, workforce operations, portals, and SaaS administration.

The current codebase contains 91 repository files, 141 service files, 104 hooks, and 185 feature components. Existing strengths include:

- organisation IDs and audit metadata on the shared base record;
- tenant-scoped repository methods and defensive cross-tenant checks;
- organisation memberships, switching, entitlements, and role-aware UI;
- domain services for operational decisions instead of putting all logic in components;
- immutable Firestore audit-log rules;
- operational alerts and automation with dry-run, deduplication, and prepared-message concepts;
- document metadata, versions, links, and tenant-scoped Storage paths;
- extensive application and Firebase rules tests.

### What already supports the vision

| Capability | Existing foundation | Reuse direction |
| --- | --- | --- |
| System of record | Mature typed operational domains | Keep as authoritative transactional source |
| Knowledge sources | Documents, communications, reports, feedback, notes | Link into a knowledge catalog; do not duplicate source truth |
| Intelligence inputs | Analytics, alerts, attendance, finance, consent, events | Expose only through authorised retrieval services |
| Action layer | Automation rules, executions, notifications, follow-ups | Extend with proposals and approvals before autonomous execution |
| Omnichannel | Communication abstraction for email, WhatsApp, SMS, internal and print | Move real delivery to trusted server adapters |
| Governance | Roles, memberships, entitlements, audit records, rules tests | Converge on one authoritative authorization model |

### Architectural gaps and risks

#### P0 — Authorization models disagree

The application resolves an active role from `organisationMemberships`, but Firestore and Storage rules authorize operational access from `users/{uid}.organisationId` and `users/{uid}.role`. Switching organisations updates a preference and UI context; it does not change the authority source used by the rules. A multi-organisation user can therefore appear authorized in the UI while the database denies access, or retain legacy authority inconsistent with the selected membership.

This must be corrected before any knowledge retrieval or AI execution is introduced.

#### P0 — Platform privilege shortcuts are too broad

The current working rules grant platform administration through a tenant-style `super_admin` role and verified email patterns, including a demo identity and a wildcard cron address pattern. The generic collection rule then grants platform administrators unrestricted reads and writes. Platform authority should come from a narrowly issued platform claim or a server-controlled platform membership, not a tenant role or account naming convention.

The rules file also has both staged and unstaged edits. Its deployed state must be compared with the intended source before another rules deployment.

#### P0 — Trusted work runs in the browser

The application is a Firebase client SPA with no first-party server execution layer in this repository. Audits, automation execution, provisioning, billing orchestration, and simulated communication delivery are initiated from client services. Security rules can constrain records, but they cannot make client-authored audit facts or external actions trustworthy.

Knowledge ingestion, extraction, AI retrieval, model calls, approvals, and actual communication delivery require a trusted backend boundary.

#### P1 — Audit logging is best-effort and client-authored

`auditService.log` catches failures and permits the primary operation to succeed. That is appropriate for low-risk telemetry but insufficient for finance reversals, role changes, consent decisions, sensitive knowledge access, AI recommendations, and approved actions. Audit records also lack request correlation, purpose, source provenance, decision inputs, outcome, and redaction metadata.

#### P1 — Runtime data contracts are permissive

Firestore records are cast to TypeScript interfaces rather than validated at runtime. Recent demo failures from legacy session and group fields demonstrate the risk. Schema versions, validators, migrations, and explicit compatibility adapters are needed before ingestion introduces more heterogeneous data.

#### P1 — Repository reads are capped rather than paginated

The shared repository limits organisation queries to 250 records without returning a cursor or completeness signal. Analytics, ingestion, retrieval, and automation cannot treat such results as complete.

#### P1 — No Knowledge Catalog or ingestion lifecycle exists

Documents and communications can act as sources, but there is no knowledge-item model, revision history, verification workflow, sensitivity policy, source provenance, access decision, ingestion job, extracted representation, or governed retrieval interface.

#### P2 — Tests confirm the current rules, not the intended multi-organisation policy

The suite covers cross-tenant access using the legacy user profile and tests membership records separately. It does not prove that switching memberships changes database and Storage authorization. There are no adversarial tests for the email-based platform shortcuts, tenant suspension at the data layer, knowledge sensitivity, retrieval filtering, approval gates, or server-only audit fields.

#### Delivery risk

The working tree currently contains 61 staged, unstaged, or untracked entries, including `.orig` and `.rej` conflict artifacts and changes to rules, dependencies, UI, scripts, and hosting cache metadata. These changes need ownership and release reconciliation before foundation work is branched or deployed.

## Security assessment

```json
{
  "score": 2,
  "summary": "Major remediation is required before knowledge or AI features. Basic tenant filtering is strong for legacy single-organisation users, but the active membership used by the application is not the authority source used by Firestore or Storage. Platform privilege shortcuts and client-authored trusted events further weaken the governance boundary.",
  "findings": [
    {
      "check": "Authority Source",
      "severity": "major",
      "issue": "Operational rules authorize from the legacy user profile while application authorization uses the active organisation membership.",
      "recommendation": "Make active organisation membership and status the common authority source in application policy, Firestore rules, Storage rules, and tests. Keep platform authority separate."
    },
    {
      "check": "Admin Bootstrapping & Privileges",
      "severity": "major",
      "issue": "Tenant-style super_admin and verified email patterns can produce global platform access, and a generic rule then grants unrestricted collection access.",
      "recommendation": "Use narrowly issued custom claims or server-controlled platform memberships, remove wildcard and demo-email authority, and enumerate platform collection permissions."
    },
    {
      "check": "Business Logic vs. Rules",
      "severity": "major",
      "issue": "The userPreferences write required by organisation switching is not explicitly authorized for ordinary users, and selected membership context is not reflected in operational rules.",
      "recommendation": "Add owner-only preference rules and end-to-end emulator tests that switch between two active memberships with different roles."
    },
    {
      "check": "Update Bypass",
      "severity": "moderate",
      "issue": "Generic domain updates preserve base fields but do not validate collection-specific immutable fields, field types, arrays, strings, or legal state transitions.",
      "recommendation": "Add collection-specific validators and affected-key/state-transition checks, prioritising identity, finance, consent, communications, audit, and knowledge."
    },
    {
      "check": "Storage Abuse",
      "severity": "minor",
      "issue": "Storage enforces file size and MIME allowlists, but file names and path segment lengths are not constrained and all internal readers can read several sensitive document areas.",
      "recommendation": "Validate path metadata and apply document sensitivity/access policy instead of broad internal-role reads."
    },
    {
      "check": "Type Safety",
      "severity": "moderate",
      "issue": "Base rules validate only shared fields; most domain fields are accepted without type, length, enum, or cardinality checks.",
      "recommendation": "Introduce reusable domain validators and parity tests for create and update."
    }
  ]
}
```

## Proposed change

### NOW — secure the foundation

#### Slice 0: establish a releasable baseline

Goal: make source, tests, and deployed Firebase configuration traceable.

Implementation:

1. Reconcile the 61 working-tree entries by owner and intent.
2. Remove conflict artifacts only after confirming they are obsolete.
3. Compare live Hosting and rules releases with Git source.
4. Separate app, rules, data migration, and demo-data commits.
5. Add a release manifest containing commit, schema version, rules version, and build timestamp.

Acceptance: a clean branch can reproduce the current intended app and all deployments identify their source commit.

#### Slice 1: unify tenant and platform authorization

Goal: one authorization decision across UI, services, Firestore, Storage, and future backend APIs.

Implementation:

1. Define `AuthorisationContext` with actor, active organisation, active membership, platform authority, tenant status, permission, and purpose.
2. Use deterministic active membership records as tenant authority in Firestore and Storage rules.
3. Separate platform claims from organisation roles; remove email-pattern and demo-account privilege shortcuts.
4. Add owner-only `userPreferences` access and explicit switching behavior.
5. Enforce suspended/restricted tenant policy in rules, not only navigation.
6. Add two-tenant, two-membership, role-change, disabled-membership, suspended-tenant, and platform-boundary emulator tests.

Database impact: membership records become authoritative; existing user role and organisation fields remain temporarily for migration compatibility and are then deprecated.

Security impact: closes the largest authorization inconsistency and creates the boundary every retrieval and action service will reuse.

#### Slice 2: introduce enforceable data contracts

Goal: make the operational system reliable enough to feed knowledge and intelligence.

Implementation:

1. Add schema version and runtime decoding at repository boundaries.
2. Inventory legacy aliases and migrate them idempotently.
3. Add cursor pagination and completeness metadata.
4. Define collection-specific rule validators and legal state transitions for high-risk domains.
5. Use server timestamps or a trusted clock for consequential records.

Database impact: additive `schemaVersion` followed by controlled migrations; no destructive rewrite without a dry run and rollback export.

#### Slice 3: create a trusted execution and audit boundary

Goal: keep secrets, model calls, ingestion, high-risk mutations, and external delivery out of the browser.

Implementation:

1. Add a small Cloud Functions v2 backend with authenticated callable/HTTP entry points.
2. Resolve authorization server-side for every operation.
3. Introduce an `OperationEnvelope` containing request ID, actor, organisation, purpose, permission, input references, and idempotency key.
4. Write immutable audit events from trusted code with correlation ID, decision, policy version, source references, outcome, and safe redaction.
5. Require audit success in the same controlled workflow for consequential actions; retain best-effort logging only for non-critical telemetry.

Security impact: secrets and privileged workflows become server-only; high-impact actions gain a verifiable trail.

#### Slice 4: define the Knowledge Catalog contract

Goal: add the minimum domain foundation without prematurely adding a copilot or vector database.

Initial records:

- `knowledgeSources`: source identity, provenance, checksum, capture method, owner, and retention.
- `knowledgeItems`: organisation, category, title, canonical content, sensitivity, access level, confidence, verification status, owner, programme, and effective dates.
- `knowledgeRevisions`: immutable content and metadata revisions with verification evidence.
- `knowledgeLinks`: typed links to operational records and other knowledge items.
- `knowledgeIngestionJobs`: capture, extraction, classification, verification, indexing, and failure state.
- `knowledgeAccessEvents`: purpose-bound retrieval decisions without storing unnecessary prompt content.

Every catalog record is organisation-scoped. Source content remains in its authoritative operational record or protected Storage object; the catalog stores provenance and a governed representation.

Acceptance: staff can create, revise, verify, retire, link, and search metadata for a knowledge item; unauthorized roles and other organisations cannot discover its existence.

### NEXT — build the System of Knowledge

1. Add ingestion adapters for existing documents, staff notes, communications, reports, and FAQs.
2. Implement `Capture → Extract → Classify → Structure → Verify → Store → Index` as idempotent backend jobs.
3. Add an authorised retrieval service that applies organisation, role, sensitivity, verification, purpose, and record-level access before search results leave the service.
4. Begin with metadata and lexical search; adopt embeddings only after a measured retrieval benchmark justifies them.
5. Add verification queues, stale-knowledge alerts, retention workflows, and source/revision views.
6. Measure unanswered internal and parent questions to create knowledge-gap candidates; a human approves publication targets.

### LATER — intelligence and controlled action

1. Introduce read-only Operations and Teacher copilots against the authorised retrieval service.
2. Store citations, policy version, retrieval decision, and confidence for every generated recommendation.
3. Add `ActionProposal → Review → Approval → Execution → Outcome` records.
4. Require human approval for messages, finance, consent, learner-sensitive changes, staff decisions, and external publication.
5. Connect real email, WhatsApp, SMS, website, portal, voice, and external-agent adapters only through the trusted action gateway.
6. Add bounded automation after outcome metrics demonstrate safety and value.

## Files affected by the proposed NOW work

Expected areas, subject to slice-level design review:

- `src/types/` for authorization, schema, knowledge, ingestion, audit, proposal, and approval contracts;
- `src/repositories/` for runtime decoding, pagination, and new catalog repositories;
- `src/services/` for authorization, knowledge lifecycle, governed retrieval, and action policy;
- `src/hooks/` and `src/features/knowledge/` for catalog workflows only after service contracts exist;
- `firestore.rules`, `storage.rules`, and `firestore.indexes.json` for membership authority and catalog policy;
- `functions/` for trusted audit, ingestion, retrieval, and execution entry points;
- `tests/rules/` and service tests for adversarial tenant, sensitivity, approval, and provenance cases;
- `docs/` for ADRs, data dictionary, threat model, retention policy, and operator runbooks.

## Tests and quality gates

Current observed baseline:

- application tests: 29 files, 382 tests passing;
- Firebase rules tests: 2 files, 21 tests passing;
- production build: passing;
- lint: passing with 59 warnings and no errors.

Required gates for each NOW slice:

1. Unit tests for policies and state transitions.
2. Firestore and Storage emulator adversarial tests.
3. Cross-tenant and cross-membership integration tests.
4. Migration dry run, idempotency test, before/after counts, and rollback artifact.
5. Local production build and signed-in smoke test.
6. Hosting-only, rules-only, functions-only, and migration releases kept independently reversible.

## Documentation decisions

Create ADRs before implementation for:

1. authoritative tenant and platform identity;
2. trusted execution boundary;
3. knowledge source versus knowledge representation;
4. sensitivity and access-level lattice;
5. audit guarantees and redaction;
6. retrieval/indexing technology after benchmark evidence;
7. approval policy for consequential actions.

Non-negotiable constraints:

- no client-side model keys or privileged service credentials;
- no cross-tenant retrieval index without cryptographically and logically enforced partitioning;
- no AI access that bypasses the same service and rule policy used by humans;
- no uncited answer presented as verified organisational knowledge;
- no sensitive or consequential external action without an applicable approval policy;
- no silent use of unverified knowledge as operational truth;
- no destructive migration without export, dry run, reconciliation, and rollback procedure.

## Next improvement

Approve the NOW sequence, beginning with Slice 0 and Slice 1. The first implementation should be the authorization convergence and its adversarial tests—not a copilot UI, model integration, or vector index.
