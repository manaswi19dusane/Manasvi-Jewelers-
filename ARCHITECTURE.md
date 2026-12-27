# Vault architecture

React Router serves the Vault, galleries, details, shared trays and studio. The brand reveal runs alongside navigation. Motion controls pointer springs, gallery positioning and studio steps. A lazy GSAP module handles scroll-linked camera movement and section reveals. CSS and native view transitions preserve a shared image between gallery and detail. Reduced motion and limited devices skip the camera and scroll timeline. No inferred product rotation is rendered.

## Catalogue

CatalogueProvider holds one read-only snapshot per page load. The browser uses a typed Supabase publishable client. The product service fetches category, collection, settings and initial product data concurrently. Product metadata travels in UUID keyset pages of 200 with related image paths and memberships. The normalized catalogue indexes IDs and slugs. Search, filters, related pieces and tray selections share that snapshot. The UI renders 16 results per increment and lazy loads gallery photos. Large collections will need server-side search and route-specific pagination to avoid fetching all metadata on initial load.

## Entity relationships

```mermaid
erDiagram
  categories o|--o{ categories : parent
  categories ||--o{ products : classifies
  products ||--o{ product_images : illustrates
  products ||--o{ product_collections : includes
  collections ||--o{ product_collections : groups
  categories o|--o{ custom_design_requests : classifies
  products o|--o{ custom_design_requests : inspires
  custom_design_requests ||--o{ custom_request_images : owns
  auth_users ||--o| admin_profiles : authorizes
  store_settings {
    integer id PK
    text store_name
    date opening_date
  }
```

## Security boundaries

All application tables use RLS and explicit grants. The private invoker function checks an active admin or owner profile for the authenticated user. Only the caller's own active profile is visible through profile RLS. Assignment requires a trusted operator. Guests see active categories and collections, released products, their public links and photos, and showroom settings. Request data is read-only for admins. No browser role has a request insertion grant.

The public buckets jewellery-images, collection-images and brand-assets hold only material cleared for permanent public distribution. Direct public file delivery bypasses metadata read policies. Remove files via the Storage API when withdrawing content and account for caching. Never stage private files in those buckets. Product paths begin with product UUIDs. The private custom-design-references bucket permits authenticated administrator reads only. No public reference upload exists. Enforce content inspection in a future upload service in addition to bucket MIME, size and path limits. See [Supabase Storage access model](https://supabase.com/docs/guides/storage/buckets/fundamentals) and [RLS guide](https://supabase.com/docs/guides/database/postgres/row-level-security).

Guest trays persist IDs and list names in LocalStorage. Share URLs contain only IDs. Studio photos use temporary blob URLs revoked on removal or exit. The separate legacy SQLite opt-in API is independent of catalogue and custom requests.
