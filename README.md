# EventRadar

**A bilingual event calendar for a go-to-market team, researched and vetted by AI every week and published only after a human approves it.**

**Live demo:** [eventradar-three.vercel.app](https://eventradar-three.vercel.app/)

![EventRadar calendar](docs/calendar-en.png)

> This repository is a white-labeled case study. The original was built for a B2B startup; its name, branding and data have been removed. Every event, organizer and link in the demo is fictional (links point to `example.org`).

## The problem

A small team selling to HR leaders and contact-center (BPO) operators, while also recruiting developers and educators, needed to be at the right events in two regions: Colombia and the San Francisco Bay Area. In practice:

- Finding events meant hours of searching every week across organizer sites, newsletters and listings.
- Many listings were stale, undated or second-hand, so people booked travel on dates nobody had confirmed.
- There was no shared view of *why* an event mattered or what to do next, and past events cluttered the list.
- Half the team worked in Spanish, half in English.

## What I built

Two pieces that work together:

| Piece | What it does |
| --- | --- |
| **The calendar (this repo)** | A fast static site. Switch region and language (EN / ES), browse by audience (HR & Talent, BPO & CX, Tech talent), and see for each event the date, place, cost, a fit score, whether the date was verified, why it's worth going, and the next step. Download one event or the whole region as `.ics` for Google Calendar, Outlook or Apple Calendar, or the region as a PDF. |
| **The research workflow** | An [n8n workflow](https://github.com/ceq2000/n8n-ai-automations/tree/main/workflows/02-ai-event-radar) that runs every Friday: it searches the web per region and audience, has Claude extract and vet each event into structured bilingual JSON, drops past and low-fit events, de-duplicates, asks the team to approve in Slack, then commits `data/events.json` here. The site redeploys from that commit. |

```mermaid
flowchart LR
    A[Friday schedule] --> B[Web search<br/>region × audience]
    B --> C[Claude extracts & vets<br/>EN + ES, fit score, verified?]
    C --> D[Rules: prune past,<br/>window, threshold, dedupe]
    D --> E{Slack: Publish?}
    E -->|yes| F[Commit data/events.json]
    F --> G[Static site redeploys]
```

| Spanish, Bay Area, Tech talent |
| --- |
| ![Calendario en español](docs/calendar-es.png) |

## The result

- Weekly event research went from a few hours of manual searching to a two-minute review in Slack.
- Every event says whether its date was checked on the organizer's own page, so nobody books travel on a rumor.
- Each card ends with a concrete next step (register, apply, ask about sponsorship), so the calendar drives action, not just awareness.
- One calendar serves the Spanish- and English-speaking halves of the team.

## Tech

- Plain HTML, CSS and JavaScript modules. No framework and no build step.
- Data in one JSON file (`data/events.json`), written by the n8n workflow. Git history is the audit log.
- iCalendar export written to RFC 5545 (escaping, UTF-8-safe line folding, all-day events).
- PDF export with jsPDF, loaded only when needed.
- Node's built-in test runner for the date, demo, export and data-shape logic; GitHub Actions CI.
- Demo mode: the sample data is shifted so it always looks like it was refreshed last Friday, so the demo never goes stale. Real data (`"demo": false`) is shown as-is.

## Run it locally

```bash
npm start        # serves the folder at http://localhost:3000
npm test
```

Or open the folder with any static server (`python3 -m http.server`). Deploy by importing the repo into Vercel, Netlify or GitHub Pages; there is nothing to build.

## Data format

```jsonc
{
  "updated": "2026-11-27",
  "demo": true,
  "regions":    [{ "id": "colombia", "label": { "en": "Colombia", "es": "Colombia" } }],
  "categories": [{ "id": "hr", "label": { "en": "HR & Talent", "es": "RR. HH. y talento" } }],
  "notes": { "colombia:bpo": { "en": "…", "es": "…" } },
  "events": [{
    "id": "andes-people-forum-2026-12-09",
    "region": "colombia", "category": "hr",
    "start": "2026-12-09", "end": "2026-12-09",
    "url": "https://…", "verified": true, "fit_score": 86,
    "en": { "name": "…", "when": "…", "where": "…", "focus": "…", "cost": "…", "why": "…", "action": "…", "source": "…", "note": "…" },
    "es": { "…": "…" }
  }]
}
```

## Want one for your team?

I can build a version tailored to your team: your regions and audiences, your sources (events, webinars, trade shows, RFPs, grant deadlines), your approval step and the tools you already use.

- Portfolio and contact: [ceq2000.github.io](https://ceq2000.github.io/)
- Hire me on Upwork: [upwork.com/freelancers/~017a0024bb2f05f1a2](https://www.upwork.com/freelancers/~017a0024bb2f05f1a2)

## License

MIT
