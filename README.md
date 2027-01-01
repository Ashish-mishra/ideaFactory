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
| `/popular/` | Gifts ranked by shopper activity, by occasion, person and type. Shows labelled picks until there is enough data |
| `/wishlists/`, `/wishlists/edit/#<id>.<key>`, `/wishlist/?id=` | Make, edit (private link) and view a public wishlist |
| `/shops/` | Every shop we link to, who runs it, whether we are paid, how we choose |
| `/partners/` | Shops apply to be listed |
| `/shop-account/` | Approved shops sign in, add gifts and see their own numbers |
| `/insights/` | Owner only: approve shops and their gifts, and see briefs, unmet demand, searches and clicks. Needs the access key |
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
| Words the gift finder understands | `portal/lib/understand.ts` |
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
| `NEXT_PUBLIC_SHOP_CLIENT_ID` | `ShopClientId` output of `IdfInterestStack`. Shop sign-in is unavailable without it |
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

Demand is kept as daily totals (`pk = STAT#<date>`) for 400 days, with no visitor records.

### Popular gifts

One point for a shop link press or a wishlist add, at most once per person, gift and day, over the last 30 days. A gift needs 5 points in a list to be ranked there (`MIN_POINTS` in `infra/lambda/interest/popular.ts`), and a list needs 3 ranked gifts to replace our picks. Only the order is published, never the counts.

### Wishlists

No accounts. Creating a list returns an id for the public link and a key for the private editing link. Only a hash of the key is stored, so a lost key can't be recovered. Friends' marks are stored without names. Lists expire 400 days after the last change. Visitors can report a list, which emails you once, and you can delete it at `/insights/`.

Code: `infra/lambda/interest/wishlists.ts`. Records: `WISHLIST#<id>` and `REPORT`.

### Shop accounts

1. A shop applies at `/partners/` and you get an email.
2. Approve it at `/insights/`. Cognito emails the shop a temporary password, valid for 7 days. Accounts can't be created any other way.
3. The shop adds gifts at `/shop-account/`. Links must be on the shop's own site. Each gift, and each change, waits for your approval. The approved version stays up in the meantime.
4. You can pause, resume or remove a shop. Removing deletes its gifts and sign-in.

Approved gifts load from the API in the browser, so they appear within about 5 minutes without a deploy. That also means they aren't in the static pages, `gifts.json` or `llms.txt`.

Code: `infra/lambda/interest/shops.ts`. Records: `PARTNER` (applications), `SHOP`, `SHOPUSER` (Cognito user to shop) and `LISTING`. Cognito's own sender allows about 50 emails a day.

Suggestions are stored in the `ideafactory-interest` table under `pk = SUGGESTION`.

Pushes to `main` that touch `portal/**` deploy the site (`.github/workflows/deploy-portal.yml`).

## The original startup-idea generator

`ideas/` and `generator/` belong to the project's first version, a daily scored startup idea. The site no longer uses them. Setup notes are in `docs/SCHEDULE_SETUP.md`.
