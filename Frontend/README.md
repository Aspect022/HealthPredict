# HealthPredict website

Next.js 15, React 19 and Tailwind. It needs the [backend](../Backend/README.md) for the checks and for reading reports.

```bash
npm ci
npm run dev
```

The backend's address is `NEXT_PUBLIC_API_URL`, and the default is `http://localhost:8000`. It is built into the site, so build again after changing it.

| Address | What it is |
| --- | --- |
| `/` | Upload a report or choose a check |
| `/report` | The values found in the report, next to their usual ranges |
| `/diabetes`, `/heart` and six more | One check each, all from `app/[check]/page.tsx` |
| `/profile` | Earlier results, kept in this browser |
| `/login`, `/signup` | Optional accounts. The checks don't need one |

To change a question, a range or an example, edit `lib/checks.ts`. The number codes there must match `Backend/models/manifest.json`.
