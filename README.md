responsive, Bangladesh-focused random text-chat prototype.

## Run locally
1. Install Node.js 18 or newer.
2. In this folder, run `npm install`.
3. Run `npm start`.
4. Open `http://localhost:3000`.

## Included
- Adults-only self-declaration screen (not robust age verification)
- Random one-to-one text matching
- Next person, report, and block controls
- Basic message length and rate limits
- Responsive mobile-first interface

## Important before public launch
This is a prototype, not a production-ready service. The current age checkbox is not proof of age. Before launch, add a legally reviewed age-assurance provider and prevent under-18 access. Also add Bangladesh-specific legal/privacy review, HTTPS, secure session handling, persistent moderation/report review, abuse detection, IP/device rate limits, database-backed blocks, data retention/deletion controls, operational contact details, and a tested incident-response process.

The prototype stores reports only in server memory, does not verify that a user is physically in Bangladesh, and does not provide end-to-end encryption. Do not describe chats as private or secure. Do not collect identity documents yourself; use a reputable specialist if age assurance is required.
