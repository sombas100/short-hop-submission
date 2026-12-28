# Short Hop

Short Hop turns long URLs into short, shareable links. Paste a destination, optionally choose a custom slug or an expiry time, then copy the result. A link without an expiry stays active while its record remains in the database.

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

- `client/src/pages/ShortenerPage.tsx` handles the form, result display and clipboard interaction.
- `server/src/routes/links.route.ts` validates input and handles HTTP responses; `server/src/services/links.service.ts` generates slugs, stores links and resolves redirects.
- PostgreSQL is the source of truth. The `short_links` table uses the slug as its primary key, so lookups are indexed and the database enforces uniqueness. A generated-code collision is retried; a custom-slug conflict is returned to the user.
- Redirect lookups check an in-memory cache before querying PostgreSQL. The cache holds up to **500 entries** and retains an entry for up to **60 seconds**, never beyond the link’s expiry. A hit moves that entry to the most recently used position. The route checks expiry independently and sends `Cache-Control: no-store` on successful redirects so a browser doesn’t reuse an old redirect.

The cache is per process and starts empty after a restart; the links themselves remain in PostgreSQL. A shared cache would be a reasonable next step if traffic were split across multiple backend replicas.

## Manual smoke tests

| Scenario                                           | Observed result                                                                                  |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Create a link from the browser and open the result | The generated eight-character link opens the requested destination.                              |
| Request the same active short URL twice            | Both responses are `302` with the same `Location`.                                               |
| Visit an expiring link before and after expiry     | `302` before expiry, then `410` with no `Location` header.                                       |
| Reuse a custom slug for a different destination    | The form reports that the slug is in use; the original still redirects to its first destination. |

Optional utmSource, utmMedium, and utmCampaign fields add utm_source, utm_medium, and utm_campaign to the destination URL. Existing unrelated query parameters are preserved. If a UTM field is left blank, it doesn’t replace an existing value. Short Hop adds the tags but doesn’t collect analytics.

## Recent Links

Short Hop remembers the last five links created in this browser. Clearing local history removes them from the list without deleting the short links.
