# OINPScoreCalc

Unofficial EOI points calculator for the Ontario Immigrant Nominee Program (OINP) **Ontario Workforce Priority** stream.

- Eligibility screening first (job offer, TEER-based work experience, language, education, legal status, intention; or self-employed physician). If you're not eligible, it tells you why.
- All 11 scoring factors on one page (Employment 72, Education 20, Language 25, Regionalization 15 — max 132; 117 for self-employed physicians), with a live score card.
- Presets: recent Ontario master's grad, 2-year worker, skilled trade, overseas engineer, PSW, truck driver, self-employed physician.
- Sub-pages: requirements, scoring factors, regions, eligible institutions, about.
- No data is stored or sent anywhere. Pure static HTML/CSS/JS, no build step.

## Run locally

Open `index.html` in a browser, or:

```bash
python3 -m http.server 8000
```

## Deploy

Any static host works (GitHub Pages: Settings → Pages → Deploy from branch `main`, root).

## Disclaimer

Not affiliated with the Government of Ontario, OINP or IRCC. Rules summarized from the ontario.ca Ontario Workforce Priority stream page (updated November 18, 2026). For reference only; the Ontario Immigration Act, 2015 and O. Reg. 422/17 prevail.
