# Short Hop

Short Hop turns long URLs into short, shareable links. Paste a destination, optionally choose a custom slug, set an expiry time, or add campaign tags, then copy the result. A link without an expiry stays active while its record remains in the database.

Built for the Reward Flight Finder take-home assignment with React, TypeScript, Vite and Tailwind CSS on the frontend, and Express, Knex and PostgreSQL on the backend.

## Run locally

You’ll need Docker running with the Compose plugin. From the repository root, copy `.env.example` to `.env` if you don’t already have one, then start the stack.

**PowerShell**

```powershell
if (-not (Test-Path -LiteralPath '.env')) {
    Copy-Item -LiteralPath '.env.example' -Destination '.env'
}
docker compose up --build
```

**Bash**

```bash
test -f .env || cp .env.example .env
docker compose up --build
```

Open [the app](http://localhost:3000). The API and generated short links use [port 8000](http://localhost:8000) by default. The `db-migration` service applies the Knex migrations at startup; an exit code of `0` for that service is expected. You don’t need a local Node or PostgreSQL installation for the Compose workflow. Use `docker compose down` to stop the stack without removing the database volume.

The root `.env.example` is the starting point for local configuration. `VITE_API_URL` is the browser-facing API address. `PUBLIC_BASE_URL` can override the public origin used to generate short links if it is passed to the backend environment. Use a browser-reachable origin, not a Docker-only service name. Keep real secrets out of Git.

## API

| Method and path   | Behaviour                                                                                                                                |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /api/links` | Creates a link and returns `201 Created` with `slug`, `shortUrl`, `destinationUrl` and `expiresAt`.                                      |
| `GET /:slug`      | Returns `302 Found` with a `Location` header for an active link, `404 Not Found` for an unknown slug, or `410 Gone` for an expired link. |

`destinationUrl` must be an absolute HTTP or HTTPS URL. Omit `slug` to generate an eight-character code. A custom slug can be 1–32 characters long, use lowercase letters, numbers and hyphens, and must start with a letter or number. A slug already in use returns `409 Conflict`; it never overwrites an existing link. Invalid input returns `400 Bad Request`. If set, `expiresAt` should be a future ISO 8601 timestamp with a time zone. The form takes local time and sends it as UTC.

Optional `utmSource`, `utmMedium` and `utmCampaign` fields add `utm_source`, `utm_medium` and `utm_campaign` to the destination URL. Unrelated query parameters are preserved. A blank field leaves any existing tag unchanged. Short Hop adds these tags but doesn’t collect analytics.

To create and verify a link from PowerShell:

```powershell
$link = Invoke-RestMethod -Method Post `
  -Uri 'http://localhost:8000/api/links' `
  -ContentType 'application/json' `
  -Body '{"destinationUrl":"https://example.com/"}'

curl.exe -i $link.shortUrl
```

The last command should show `302 Found` and `Location: https://example.com/`. Don’t add `-L` if you want to inspect the redirect itself.

## How it works

- `client/src/pages/ShortenerPage.tsx` coordinates form submission, the API request, clipboard feedback and recent-link state.
- `client/src/components/ShortenerForm.tsx` renders the form, including optional expiry and campaign settings. `client/src/components/ShortLinkResult.tsx` renders the generated link and copy feedback.
- `client/src/components/RecentLinks.tsx` renders browser-local history. `client/src/lib/recentLinks.ts` handles storage and limits the list to five entries.
- `server/src/routes/links.route.ts` validates input and handles HTTP responses. `server/src/services/links.service.ts` generates slugs, stores links and resolves redirects.
- PostgreSQL is the source of truth. The `short_links` table uses the slug as its primary key, so lookups are indexed and the database enforces uniqueness. The service retries generated-code collisions and returns a conflict for duplicate custom slugs.
- Redirect lookups check an in-memory cache before querying PostgreSQL. The cache holds up to **500 entries**, with a lifetime of up to **60 seconds** per entry, never beyond the link’s expiry. A hit moves the entry to the most recently used position. The route checks expiry independently and sends `Cache-Control: no-store` on successful redirects so a browser doesn’t reuse an old redirect.

The cache is per process and starts empty after a restart; the links themselves remain in PostgreSQL. A shared cache would be a reasonable next step if traffic were split across multiple backend replicas.

## Recent links

Short Hop remembers the last five links created in this browser, so users can find or copy them again after a refresh. It saves the short URL, destination hostname and expiry locally. Clearing local history removes those entries from the browser without deleting the underlying short links.

## Manual smoke tests

| Scenario                                            | Observed result                                                                                  |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Create a link from the browser and open the result  | The generated eight-character link opens the requested destination.                              |
| Request the same active short URL twice             | Both responses are `302` with the same `Location`.                                               |
| Visit an expiring link before and after expiry      | `302` before expiry, then `410` with no `Location` header.                                       |
| Reuse a custom slug for a different destination     | The form reports that the slug is in use; the original still redirects to its first destination. |
| Create a link with source, medium and campaign tags | All three UTM tags appear on the redirect destination.                                           |
| Refresh after creating links                        | Recent links are still available after the refresh.                                              |

## Possible improvements

These ideas are not implemented in this submission.

- **Destination preview.** Offer an optional preview link that shows the destination domain and expiry before continuing. This helps someone decide whether to trust a link they received, without adding friction to every redirect.
- **QR codes for offline campaigns.** Let users download a QR code for a short link they can put on a flyer, poster, or event sign. A distinct UTM source for the printed version would help distinguish scans from visits through the same campaign’s online links.
- **Private link management and basic analytics.** Give link owners a way to disable a link early and see aggregate daily redirect counts. Keep that view private, avoid collecting personal identifiers, and make sure a disabled link is removed from the redirect cache immediately.
