# Implementation and verification

## Available locally

- The Vault opening, responsive gallery, wedding selector, magnifier, search, tray, comparison and local studio are available for review.
- Supabase migration, taxonomy seed, typed catalogue services, RLS policies and storage configuration are in the repository. The production catalogue requires a configured project and verified published photos.
- The 17 automated app checks include a real Supabase JavaScript client against mocked HTTP responses. They cover separate Gold and Silver sections, Silver Rings, Jodve, paging, shared membership, photo order, search, local references, consent and existing contact functionality.
- The embedded PostgreSQL check applies the migration and seed, then executes supabase/tests/access.sql with temporary fixtures. It checks guest reads, draft and scheduled content, writes, duplicate codes and membership, profile changes, inactive and active admin boundaries, and private object metadata. The harness supplies minimal Auth and Storage relations. It does not exercise a live Auth server or actual Storage downloads.
- Browser checks covered desktop and phone layouts, the wedding preview, Jodve category navigation, detail view and zoom. Earlier checks covered tray sharing, comparison and annotated enquiry preparation. Native file chooser verification remains outstanding.

## Before Phase 2 sign-off

The connected account offered no dedicated Manasvi project. Local Docker startup did not yield a verified running Supabase API. No hosted database was modified. Run npm run test:api against the intended development project with approved test photographs. Verify the guest image download and denied private file access over HTTP, the administrator JWT flow and Storage MIME and size enforcement. Run the transactional SQL checks in a clean local Supabase database and review database advisors before promotion.

The dashboard, live custom request submission, public deployment and production inventory are outside this implementation. No 360-degree asset was supplied. No production business details were invented.
