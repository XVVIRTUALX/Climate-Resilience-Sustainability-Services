# CRSS Environmental Monitoring v1
Continuation of the existing Climate-Resilience-Sustainability-Services site.
The public service pages and URLs are preserved. Existing original backup directories are not edited.

## Run
Serve the repository from an HTTPS static host or locally:
```sh
python -m http.server 8000
```
Open http://localhost:8000/ and choose **Open environmental monitoring**. The four original Oxygen Security URLs now load the same tool with their own default workspace. No packages, server database, API key or live instrument connection is needed. A browser with ES modules and Web Crypto is required. Do not use sensitive records on an untrusted device.

## Workflow
Choose a workspace; record instrument/sample, measurement, timestamp, method, quality and context. Select a single parameter, site and instrument series for a chart. Simulated values are isolated by source and labelled. Unreviewed readings are never declared validated. There are no safety or compliance thresholds. The register displays up to 500 filtered records; all are included in exports. Switching workspaces retains the current session. Following a page link or closing the tab loses unsaved records.

Import a documented normalized CSV (template button) or the versioned JSON archive. A batch is rejected without changes if one row conflicts or has invalid units/fields. Existing original Oxygen Security JSON can be imported using its original workspace and legacy import mode; the old ocean phytoplankton text is retained as notes without inventing a unit. Original records are not upgraded to calibrated.

Use **Export encrypted** to create an AES-256-GCM archive (PBKDF2-SHA256, 600,000 iterations, fresh salt/nonce); keep the passphrase separately. Test restore and save a second independent copy. There is an explicit unencrypted JSON export for nonconfidential data. Data is held in memory only; no browser storage, analytics or remote submissions. The code is public; do not put observations, credentials, personal data, protected IP or archive files in GitHub. Encryption is not protection against a compromised endpoint. Downloads are browser-managed; USB location must be verified.

## CSV contract
Exact header: module,site,device,sample,parameter,value,unit,observedAt,method,quality,calibrationDate,notes,source
See monitor/core.mjs for module and parameter identifiers and exact unit strings. Time must be ISO 8601 with seconds and a UTC offset or Z. Local form time is converted to UTC. Record interval/boundaries for cumulative quantities; use method/notes for context; calibration date is optional. Source enum: manual, instrument-file, laboratory-report, legacy, demo. Quality enum: unreviewed, checked, suspect, invalid. 'Checked' denotes operator review only; never certified. Duplicate identity includes module/site/device/sample/parameter/timestamp. Use unique sample IDs for replicates. Records cannot be silently overwritten; corrections require a separately identified re-observation and documented reason.

## Instrument commissioning
See monitor/equipment.html for professional reference candidates and manufacturer references. A future adapter must be built and tested for the actual hardware/export, units, calibration and clock. This version is for observation and planning only: no remote data feeds, forecasting, safety alarms, automatic controls, regulatory calculations, clinical use or patent disclosures. Carbon data are activity records only, not an emissions inventory.

## Tests
```sh
node --test tests/monitor.test.mjs
```

## Role-specific applications (v1.1)
The original service pages remain the job-role entry points. Seven named
services now have their own `workspace.html` page. The Oxygen Security
landing page has a dedicated four-workspace app (`oxygen-monitor.html`)
and the four original individual URLs remain individual role apps. In total,
the eleven measurement workspaces plus the grouped Oxygen Security app are
twelve separately addressable tools. The combined monitoring hub remains
available separately for research/coordination and accepts mixed archives.

Every individual app has a fixed module scope, role-specific field wording,
purpose-specific measurement groups, a review register and tailored guidance.
The oxygen group has access only to freshwater, ocean, air and laboratory
records. Files containing out-of-scope records are rejected atomically; use
the combined hub when intentionally working with multiple modules. Exported
files use the app scope in the filename. Existing CRSS archives and
legacy import format remain compatible. This is client-side context
separation, **not authentication, account-based authorisation, or a privacy
boundary**. It does not restrict who can browse public code or URLs.
No sensitive data belongs in GitHub.

Carbon Audits includes an explicit draft estimator: the operator enters the
activity quantity, emission factor for that exact unit, source/version and
reporting period/boundary. The calculation prepares an unreviewed reading;
saving requires explicit operator action. There are no hardcoded factors,
automatically assigned emissions scopes, aggregation or compliance claims.
The original data/register workflow is still available.

Run both test files with `node --test tests/*.test.mjs`.

## Portable review edition (USB)
Build from this source with Node.js (no third-party packages):
```sh
node tools/build-portable.mjs ../CRSS-Portable-Review
```
Use a new output directory. Copy the complete generated folder to a USB drive,
then open its index.html in a compatible browser. The build converts only the
known named ES-module boundaries into a classic local script, retains the same
measurement logic and all 12 dedicated/grouped apps plus the combined hub.
Directory links become explicit index.html links. External reference links
still need Internet. The portable output is not a second app or a source of
truth; regenerate from this repository. It contains no credentials or data.
A browser must support local Web Crypto to encrypt archives: otherwise do not
use it for sensitive data. Test actual devices and browsers before release.
No automatic data persistence/sync is introduced. Downloads are browser-managed.
Encrypted download requests keep the unsaved-change warning active until the
same archive is selected from the intended storage and successfully decrypted.
A newer reading or other change requires a fresh archive and verification.

## Access and payments (release gate)
Access & payments is a clearly labelled, informational page only. Hnry is the
preferred prospective provider; PayHive is the planned shared integration.
No account, checkout, payment, licence enforcement or customer data is enabled.
Confirm provider capability, pricing and terms, secure identity/access,
payment receipt/reconciliation and trusted-device tests before enabling payment.
Keep future methods modular; no card credentials in GitHub or browser storage.
The review edition must not be marketed as operational or certified.

The automated portable test checks all local navigation targets, generated CSP
hashes, scripted initialisation in 13 monitoring screens using a mock DOM,
simulated readings and encrypted archive verification. It does not replace
real desktop/tablet browser testing, USB storage verification or field audits.


## Draft terms and payment resilience (1 January 2027)
The informational Terms & Conditions page is linked from the homepage and
the Access & payments page, and included in the portable review package.
It describes the proposed project-based service licence, Hnry-first payments,
PayHive-to-PūtaiaoTechPro reconciliation, customer choice of lawful payment
methods, and conditional future digital NZD support. It does not create a
contract, accept payment, store payment credentials, enable automatic renewal,
issue digital currency, or implement commercial entitlements. Any future
payment method requires legal, provider, privacy, security and settlement
review. The final contracting entity, pricing, project limits, cancellation,
refund, privacy and support terms still require approval and legal review.
No changes to any other application or integrations are made in this draft.

Reference guidance (online):
- Reserve Bank, Digital Cash: https://www.rbnz.govt.nz/money-and-cash/future-of-money/digital-cash
- NZ Commerce Commission, Unfair contract terms: https://www.comcom.govt.nz/consumers/your-rights-as-a-consumer/unfair-contract-terms/
- Consumer Protection, Subscriptions: https://www.consumerprotection.govt.nz/general-help/ways-to-buy-and-pay/subscriptions
- Office of the Privacy Commissioner, Collecting personal information: https://www.privacy.org.nz/responsibilities/collecting/


## Security responsibility and common attribution (draft v0.3)
The draft terms now distinguish responsibilities for the systems each party
controls, independent security events, evidence-based incident investigation,
reasonable safeguards and proportionate containment. No blanket exemption
from responsibility or statutory rights is proposed. Security reporting,
incident handling and liability allocation need legal and operational review
before activation. Proposed AI transparency makes clear that development
assistance is distinct from operational AI processing, and future operational
AI features require prior security/privacy/accuracy review and human oversight.
All active service and monitoring screens and the access/terms pages carry
PūtaiaoTech copyright, VOCC management on its behalf, and AI Assist attribution.
Original historical backup pages remain unchanged.
Reference guidance (online): https://www.privacy.org.nz/privacy-principles/5/
and the Commerce Commission's unfair contract terms guidance.

## Customer and management access review (v0.4)
The service catalogue shows all eight services for marketing. Each card routes
through the access review; the visitor opens draft terms and acknowledges them,
selects one service and enters a fictional project name. The selected dedicated
workspace displays the practice name from a URL fragment; no project database,
identity information or licence is created. The fragment can remain in local
browser history, so it must contain no real or confidential details.
Director/Team Manager review has a separate terms step and overview of all eight
workspaces plus the combined hub. The directory is not an authenticated role.
This is a navigation prototype, NOT an access-control boundary: direct workspace
URLs and local HTML files can be opened. Real identity, server-side entitlement,
licence/project authorization, versioned acceptance records, payment verification
and trusted offline access are release blockers. Hnry alone is planned initially;
other payment integrations remain future development. No production publication.

## Monthly and annual project licence preview (v0.5)
The proposed monthly fee is NZ$39 for one active named project in one selected
service. An annual term for the same selected service is offered for review,
with its fee, renewal, project-change entitlements, and concurrent project
rules pending owner confirmation. No real billing occurs.
Each practice workspace displays the selected billing period and its name.
Start another project goes back through terms with the same service and plan,
blocked until any dirty session is exported and verified. It creates a fresh
local session, does not alter earlier exported files, and prefixes new archive
filenames with a sanitised fictional project name. The review does not implement
a persistent project register, real project authorisation or enforced archive
project association. Do not import archives from other projects; a production
stable project ID, project-aware archive format and authorised retrieval are
required before commercial release.

## Terms-first industry, project and roster review (v0.6)
This supersedes v0.5's one-active-project model. All eight industry cards
remain visible for marketing; customers open draft terms, acknowledge them,
then choose a fictional sign-in profile and confirm that profile’s draft access conditions before the industry, monthly/annual
period, project name and job/visit reference become accessible. The management
review uses the same terms-first sequence and a fictional manager profile.
The proposed NZ$39/month base industry fee and annual alternative do not
authorise any charge; final project, job and user allowances, simultaneous
access and pricing need owner approval. Routine authorised assignment and
roster changes must not themselves trigger a payment.

Recommended production structure: organisation -> industry entitlement ->
stable project ID -> job/visit ID -> operator/shift -> observations and audit
history. Keep the project ID/name for related visits; start a separate project
when appropriate rather than overwriting previous work. Name corrections
preserve the ID, old label and change history. Rostered operators use individual
accounts, never a shared password; role/assignment restrictions and authorised
handover are production requirements.

Preview only: the selected fictional labels are shown and used in archive
filenames. Switching job retains the project label; starting a new project
clears the project/job fields; handover retains project and job. New review
sessions start empty and prompt for save and verification first if readings
are unsaved. No authenticated accounts, unique persistent project/job IDs,
shared project register, cross-user permission checks, operator audit trail,
enforced archive association, payment or automatic roster handover are
implemented. Fictional labels may appear in local browser history and local
archive filenames; no actual personal data. Final hosting, security, legal and
industry validation remain release gates. No production deployment is made.
