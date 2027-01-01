# ideaFactory (UniqueIdeas.in)

A gift discovery site for India. Visitors describe who a gift is for, and we route them to shops that sell something suitable: our own (CreateMyGift and BoxTales) and others. We also publish concepts that visitors vote on, so we know what to make next.

## What's on the site

| Page | Purpose |
|---|---|
| `/` | Gift finder, products on sale, most wanted concepts, gifting dates |
| `/find/` | Takes a brief (person, occasion, budget, timing, interests) and routes it to shops. The brief lives in the URL |
| `/gifts/` | Everything, with search and filters kept in the URL |
| `/gifts/<id>/` | A product on sale, linking to the shop that sells it |
| `/ideas/`, `/ideas/<slug>/` | Concepts: vote, get notified on WhatsApp, share |
| `/<occasion>/` | 16 editorial gift guides |
| `/occasions/` | Gifting dates and a calendar reminder download |
| `/saved/` | Saved gifts and shareable wishlists (`?list=`) |
| `/shops/` | Every shop we link to, who runs it, whether we are paid, how we choose |
| `/partners/` | Shops apply to be listed |
| `/insights/` | Owner report: briefs, unmet demand, searches, clicks, applications. Needs the access key |
| `/llms.txt`, `/gifts.json` | The catalogue for AI assistants and other software, built from the same data |
| `/about/`, `/help/`, `/privacy/`, `/terms/` | Information pages |

## Where to edit

| To change | Edit |
|---|---|
| Products, prices, product facts | `portal/data/products.ts` |
| Concepts | `portal/data/ideas.ts`, with an illustration in `portal/components/IdeaArt.tsx` |
| Shops we route to | `portal/data/merchants.ts` |
| Gift types sold at other shops | `portal/data/giftIdeas.ts` (the build fails on an unknown shop or tag) |
| Matching rules | `portal/lib/intent.ts` |
| Direct answer at the top of each guide | `portal/lib/answers.ts` |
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
| `NEXT_PUBLIC_INTEREST_API` | `InterestApiUrl` output of `IdfInterestStack`. Without it the forms are hidden, nothing is counted and `/insights/` is empty |
| `NEXT_PUBLIC_AMAZON_TAG` | Amazon Associates tag. Turns on the commission disclosure. In CI, set the repository variable `AMAZON_TAG` |
| `NEXT_PUBLIC_VOTES_API` | Optional override for the votes API |

The deploy workflow and scripts read both API URLs from CloudFormation.

## Infrastructure

AWS CDK in `infra/`, region `ap-south-1`: S3 and CloudFront (`IdfPortalStack`), votes (`IdfVotesStack`), notify-me and suggestions (`IdfInterestStack`), and the GitHub deploy role (`IdfGitHubOidcStack`).

```bash
cd infra && npm install
ALERT_EMAIL=you@example.com IP_SALT=... npx cdk deploy IdfInterestStack IdfGitHubOidcStack --profile giftshop
```

Always pass `ALERT_EMAIL` and the same `IP_SALT` when deploying `IdfInterestStack`. Leaving out `ALERT_EMAIL` removes the email alert subscription.

Create the access key for `/insights/` once. Use a long random value and keep it out of the repo:

```bash
aws ssm put-parameter --type SecureString --name /ideafactory/insights-token --value "$(openssl rand -hex 24)" --region ap-south-1 --profile giftshop
```

Demand is kept as daily totals (`pk = STAT#<date>`) for 400 days, with no visitor records. Shop applications are under `pk = PARTNER`.

Suggestions are stored in the `ideafactory-interest` table under `pk = SUGGESTION`.

Pushes to `main` that touch `portal/**` deploy the site (`.github/workflows/deploy-portal.yml`).

## The original startup-idea generator

`ideas/` and `generator/` belong to the project's first version, a daily scored startup idea. The site no longer uses them. Setup notes are in `docs/SCHEDULE_SETUP.md`.
