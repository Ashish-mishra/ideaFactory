# ideaFactory (UniqueIdeas.in)

A gift discovery site for India. It sells the gifts we make today through CreateMyGift and BoxTales, and publishes concepts that visitors vote on so we know what to make next.

## What's on the site

| Page | Purpose |
|---|---|
| `/` | Gift finder, products on sale, most wanted concepts, gifting dates |
| `/gifts/` | Everything, with search and filters kept in the URL |
| `/gifts/<id>/` | A product on sale, linking to the shop that sells it |
| `/ideas/`, `/ideas/<slug>/` | Concepts: vote, get notified on WhatsApp, share |
| `/<occasion>/` | 16 editorial gift guides |
| `/occasions/` | Gifting dates and a calendar reminder download |
| `/saved/` | Saved gifts and shareable wishlists (`?list=`) |
| `/about/`, `/help/`, `/privacy/`, `/terms/` | Information pages |

## Where to edit

| To change | Edit |
|---|---|
| Products, prices, product facts | `portal/data/products.ts` |
| Concepts | `portal/data/ideas.ts`, with an illustration in `portal/components/IdeaArt.tsx` |
| Gift guide text | `portal/lib/occasionPages.ts` |
| Guide names in menus, festival dates | `portal/lib/occasions.ts` (add each new year's dates by hand) |
| Help answers | `portal/lib/help.ts` |
| Colours and type | `portal/styles/globals.css` |

The sitemap is generated on every build. Bump `CATALOGUE_UPDATED` in `portal/scripts/generate-sitemap.ts` when products or concepts change.

## Run it

```bash
cd portal && npm install && npm run dev    # http://localhost:3000
npm run typecheck && npm run build         # static export in portal/out
```

| Build variable | Effect |
|---|---|
| `NEXT_PUBLIC_INTEREST_API` | `InterestApiUrl` output of `IdfInterestStack`. The notify-me and suggest-a-gift forms are hidden without it |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | Optional public support number, e.g. `91XXXXXXXXXX`. Shows a WhatsApp button on the help page |
| `NEXT_PUBLIC_VOTES_API` | Optional override for the votes API |

The deploy workflow and scripts read both API URLs from CloudFormation. For the support number in CI, set a repository variable named `WHATSAPP_NUMBER`.

## Infrastructure

AWS CDK in `infra/`, region `ap-south-1`: S3 and CloudFront (`IdfPortalStack`), votes (`IdfVotesStack`), notify-me and suggestions (`IdfInterestStack`), and the GitHub deploy role (`IdfGitHubOidcStack`).

```bash
cd infra && npm install
ALERT_EMAIL=you@example.com IP_SALT=... npx cdk deploy IdfInterestStack IdfGitHubOidcStack --profile giftshop
```

Always pass `ALERT_EMAIL` and the same `IP_SALT` when deploying `IdfInterestStack`. Leaving out `ALERT_EMAIL` removes the email alert subscription.

Suggestions are stored in the `ideafactory-interest` table under `pk = SUGGESTION`.

Pushes to `main` that touch `portal/**` deploy the site (`.github/workflows/deploy-portal.yml`).

## The original startup-idea generator

`ideas/` and `generator/` belong to the project's first version, a daily scored startup idea. The site no longer uses them. Setup notes are in `docs/SCHEDULE_SETUP.md`.
