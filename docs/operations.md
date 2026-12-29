# Running the Manasvi showroom

[Back to the project](../README.md) · [Architecture](../ARCHITECTURE.md) · [Verification checklist](../PROGRESS.md)

Use Node.js 24. Start with `npm ci` and `npm run dev`. Leave the Supabase variables unset to see the local studies. For a production build, configure the catalogue before running `npm run build`.

## Supabase development setup

1. Use a dedicated development project. For a fresh local stack, install Docker Desktop and run `npx supabase start` in this directory. The CLI uses `supabase/config.jsonc` and applies the SQL under `supabase/migrations`. The taxonomy seed contains categories and collections only. Review migrations before applying them to any existing database.
2. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in the ignored `.env.local` file. Use the project's URL and an `sb_publishable_` key. Never put privileged credentials in client variables. Restart Vite. Leave both variables absent for the local design demo.
3. Set up the single shop owner as described below. Public role assignment is disabled. Customers do not need to log in.
4. For a development product, use an active category, unique slug and design code. Set publication to published and published_at to a past timestamp. Attach collection IDs with optional filter labels and approved WebP or AVIF objects at `<product UUID>/<filename>`. Add the corresponding product_images rows with meaningful alt text. The first primary image takes priority, then display order. Unpublished designs and products without usable photographs stay out of the gallery. Use test data only in a test environment.
5. Set the single store_settings row for the store name, opening date, verified contact details, address, hours and directions. Use the supplied bucket paths for images. Keep stable product IDs for saved trays and slugs for design QR links. Generate QR codes only after authorised deployment.

Run `npm test`, `npm run test:db`, `npm run build` and `npm run test:api` with a configured development backend. The API check is read-only. See [architecture and ER diagram](../ARCHITECTURE.md), [verification status](../PROGRESS.md) and [Vault artwork](vault.md). `npm run types:db` regenerates TypeScript types from the migrated embedded database.

## Owner photos

1. On a dedicated project, apply the migrations in order and the taxonomy in `supabase/seed.sql`. The owner migration limits catalogue and public asset writes to one active owner. Existing non-owner admins can still inspect private requests. Resolve any duplicate active owners before applying it.
2. Disable public sign-ups. Invite the owner through Supabase Auth with a configured password setup flow and verify their identity and confirmed email. Use a trusted SQL operator to assign the verified Auth user ID the single active `owner` profile. Do not base permissions on editable user metadata. Never commit the owner’s email, password or service keys.
3. Set the public project URL and publishable key for the Vercel build. Redeploy in showcase mode to keep the existing catalogue alongside the new products. Without those settings the owner page disables uploads.
4. Open `/owner` over HTTPS and sign in. Use **Take photo** on a supported phone or **Choose from gallery**. Select the metal and category, name the design, review the preview and choose **Publish to website**. This makes the processed photo public. Owner sessions stay in memory. Leaving the page or reaching 30 minutes signs the owner out of the editor. Sign out before sharing your device.
5. To revoke access, deactivate the profile and revoke the Auth sessions. Check owner and guest access with `npm run test:db` locally before deployment and verify a real phone upload on the intended project with the owner.

## Customer contacts and WhatsApp updates

- The shop stores each submitted contact, exact consent wording, consent choice and UTC timestamp in `.private/contacts.sqlite` on the server. Guest browsing sends no contact information to this API. Use Manage WhatsApp updates to update preferences or stop messages. The latest submission per WhatsApp number determines eligibility. Changing numbers requires a separate opt-out for the old number.
- On the server, `npm run contacts` lists contact IDs, masked numbers and status. Run `npm run contacts -- 12` to inspect one current record privately, replacing 12 with its ID. There is no public contact list. Keep the database and backups private and set a customer data retention policy before launch.
- Saving an opt-in does not send messages. Configure the four private Twilio variables from `.env.example` in the server environment or a private `.env.local` file. Use a WhatsApp-enabled sender in international format and an [approved Twilio content template](https://www.twilio.com/docs/whatsapp/tutorial/send-whatsapp-notification-messages-templates) with no variable placeholders. Include the shop identity and how to unsubscribe. Review incoming requests to stop messages.
- Verify the recipient owns the number and wants the update before sending. Only after that confirmation, the operator can run `node --env-file-if-exists=.env.local server/notify.mjs 12 --confirmed-send` with the current record ID. This requests one real, potentially billable message. Check Twilio delivery logs before retrying. The command refuses withdrawn, superseded and unselected permissions. Tests use a mock provider.

## Enquiries

Use `.env.example` as a guide to create `.env.local`. Omit both Supabase placeholders if you only want to try enquiries with the demo catalogue. Set `VITE_WHATSAPP_NUMBER` to the public business number with country code, digits only. To use email instead, leave the number empty and set `VITE_ENQUIRY_EMAIL`. Restart Vite or rebuild after changing these values. All Vite client variables are public.

Without either setting, visitors can select a recipient in WhatsApp or copy their enquiry. Visitors review and send messages in their messaging app. The server stores contact submissions separately from enquiry drafts.

## Hosting

### Vercel showcase

Import this repository as a Vite project with the repository root as the project directory. The included [Vercel configuration](../vercel.json) builds the showcase with `npm run build:showcase` and serves `dist/`. The rewrite lets visitors open shared links such as `/collections/silver/jodve` and `/design/sajiri` directly.

Without Supabase configuration, this build displays the illustrative design studies. It omits the SQLite contact and subscription forms. Visitors can still prepare enquiries and share trays. Configure only verified public business details. Never upload contact databases, local environment files or message credentials.

### Node server

Use `npm start` after building for the existing Node contact-preferences API. Use persistent protected storage outside the public directory, configure CONTACT_DIRECTORY, serve over HTTPS and apply rate limits. A static host needs SPA fallbacks for deep links and cannot run the existing SQLite contact service. The public catalogue reads Supabase directly. Keep development fixtures and reference images out of public uploads.
