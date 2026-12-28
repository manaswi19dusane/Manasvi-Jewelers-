<div align="center">
  <img src="public/m.svg" width="68" alt="Manasvi gold lotus monogram">
  <h1>Manasvi Jewellers</h1>
  <p><strong>मनस्वी ज्वेलर्स</strong> &nbsp; · &nbsp; The Manasvi Jewellery Vault</p>
  <p>A digital showroom for the gold and silver jewellery of Maharashtra.</p>
  <p>
    <a href="#quick-start">Quick start</a> &nbsp; · &nbsp;
    <a href="#showroom-tour">Showroom tour</a> &nbsp; · &nbsp;
    <a href="ARCHITECTURE.md">Architecture</a> &nbsp; · &nbsp;
    <a href="docs/operations.md">Setup &amp; hosting</a>
  </p>
</div>

<table>
  <tr>
    <td align="center" width="25%"><a href="public/images/mayur-haar-detail.webp"><img src="public/images/mayur-haar.webp" width="100%" alt="Gold necklace with a pair of peacocks framing the pendant"></a><br><strong>Mayur Haar</strong><br><sub>Gold · MJ-0101</sub></td>
    <td align="center" width="25%"><a href="public/images/brahmani-nath-detail.webp"><img src="public/images/brahmani-nath.webp" width="100%" alt="Curved Maharashtrian Nath with pearls and coloured stones"></a><br><strong>Brahmani Nath</strong><br><sub>Gold · MJ-0106</sub></td>
    <td align="center" width="25%"><a href="public/images/chandra-detail.webp"><img src="public/images/chandra.webp" width="100%" alt="Silver flower ring with a pearl centre"></a><br><strong>Chandra Ring</strong><br><sub>Silver · MJ-0126</sub></td>
    <td align="center" width="25%"><a href="public/images/sajiri-detail.webp"><img src="public/images/sajiri.webp" width="100%" alt="Two silver toe rings with floral details"></a><br><strong>Sajiri Jodve</strong><br><sub>Silver · MJ-0114</sub></td>
  </tr>
</table>
<p align="center"><em>Select an image for a closer look. These AI-generated studies illustrate the local demo.</em></p>

## Quick start

Use **Node.js 24** and npm. The local demo runs without an account or API keys.

```sh
git clone https://github.com/manaswi19dusane/Manasvi-Jewelers-.git manasvi-jewellers
cd manasvi-jewellers
npm ci
npm run dev
```

Open the address printed by Vite, usually [localhost:5173](http://localhost:5173). Choose **Explore Collections → Silver Jewellery → Jodve**. Open **Sajiri Jodve**, magnify the floral detail and save it to **My Jewellery Tray**. Find it again in the Wedding collection and check the matching design ID.

## Showroom tour

| Experience | What to try | Local route |
| --- | --- | --- |
| The Vault | Swipe between the necklace, Patlya and Payal scenes. Motion adapts to reduced-motion preferences. | `/` |
| From Our Shop | Browse 19 AI-retouched shop photos by category. Group photos use one reference code per image. | `/collections/shop` |
| Gold · सोन्याचे दागिने | Explore 23 studies and six shop photos, including bracelets, a ring and hoops. | `/collections/gold` |
| Silver · चांदीचे दागिने | Browse 16 studies and 13 shop photos, with rings and Jodve featured first. | `/collections/silver` |
| Wedding | Filter by design type. Each pair of Jodve has one record shared across Wedding and Silver. | `/collections/wedding` |
| My Jewellery Tray | Combine favourites, create a wedding shortlist and share a selection with family. | `/tray` |
| Compare | Inspect up to three designs side by side, with their names, IDs and descriptions. | `/compare` |
| Custom Design Studio | Mark changes on reference photos, add notes and print a brief or save it as a PDF. | `/studio` |

Visitors can enquire about a design without placing an order. There are no product prices, carts or payments. Studio reference photos stay in the current page session. Save the brief before leaving.

## Catalogue and privacy

| Mode | Behaviour |
| --- | --- |
| Local development | With both Supabase variables unset, Vite loads [39 sample designs](src/data/designs.json), [19 shop photos](src/data/shop-photos.json) and [configurable collections](src/data/collections.json). Shop photo metal groups describe appearance. The photos do not establish purity or availability. |
| Connected showroom | Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. The gallery reads published designs and their approved images. Connection failures offer a retry. |
| Production without configuration | The catalogue stays empty. Demo studies never become stock records. Replace illustrative artwork with approved photography before launch. |

**Keep customer data private.** Only public values belong in `VITE_*` variables. The Node service stores contact preferences in a private SQLite database. Saving an opt-in sends no WhatsApp message. See the [operator guide](docs/operations.md) for consent handling, enquiry settings and hosting.

## Development

The interface uses **React 19**, **TypeScript**, **Vite**, **Tailwind CSS**, React Router and Lucide. Motion and GSAP handle gallery transitions and scroll effects. The tray uses local storage. Supabase provides the optional PostgreSQL catalogue and image storage.

| Command | Purpose |
| --- | --- |
| `npm test` | Run the app, catalogue and contact tests. |
| `npm run test:db` | Apply the schema and test access policies in an embedded PostgreSQL database. |
| `npm run test:api` | Check a configured development Supabase project with read-only requests. |
| `npm run build` | Type-check the project and build the production frontend in `dist/`. |
| `npm run build:showcase` | Build the static Vercel showcase. Without Supabase, it displays labelled design studies and hides server-dependent WhatsApp subscriptions. |
| `npm start` | Serve the built app and contact API with Node.js. |

[GitHub Actions](https://github.com/manaswi19dusane/Manasvi-Jewelers-/actions/workflows/build.yml) runs the app tests and production build on pushes and pull requests.

---

<p align="center">
  <a href="ARCHITECTURE.md">Database diagram</a> &nbsp; · &nbsp;
  <a href="docs/vault.md">Vault artwork</a> &nbsp; · &nbsp;
  <a href="docs/silver-studies.md">Silver design studies</a> &nbsp; · &nbsp;
  <a href="PROGRESS.md">Launch checklist</a>
</p>
