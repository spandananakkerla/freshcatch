# Staging: how new work reaches the live site (D-205)

Three kinds of branch, in this order of travel:

```
feature/<name>  ──►  develop  ──►  main
 one feature each     staging       the live site (production)
```

- **feature/...**: one branch per feature. Built and tested locally on the dev database. Never goes to `main` directly.
- **develop**: collects finished features. Every push to it builds the **staging site**, which has its **own database** (`freshcatch_staging`), so testing there never touches live data. This is where you click through a feature and show it.
- **main**: production. Only changed by a pull request from `develop`, opened and merged by the owner, after staging has been checked. A merge to `main` is the only thing that runs migrations on the live database.

## One-time setup (owner, about 20 minutes)

1. **Neon**: in the Singapore project, create a database named `freshcatch_staging` (same project and role as `neondb` and `freshcatch_dev`). Copy its pooled and direct connection strings. Do not paste them in chat.
2. **Vercel, Settings, Environment Variables**: add these for **Preview**, and set the branch filter to **develop** (so other branches never get them):
   - `APP_DATABASE_URL`: the pooled string of `freshcatch_staging`
   - `APP_DIRECT_DATABASE_URL`: the direct string of `freshcatch_staging`
   (the `APP_` names, not `DATABASE_URL`: Vercel locks the Neon connection's own `DATABASE_URL`, D-121. Set both or neither.)
   - `NEXTAUTH_SECRET`: a different random value from production
   - `NEXTAUTH_URL`: the staging address (step 4)
   - `ANTHROPIC_API_KEY`: optional; leave it out and every AI feature uses its labelled fallback
   - `STAGING_DB_NAME`: leave unset (the default `freshcatch_staging` is checked by the build)
3. **Vercel, Settings, Git, Ignored Build Step**: so only `develop` and `main` build, set the command to
   `if [ "$VERCEL_GIT_COMMIT_REF" = "develop" ] || [ "$VERCEL_GIT_COMMIT_REF" = "main" ]; then exit 1; else exit 0; fi`
   (exit 1 means "build"). Feature branches then cost no build minutes.
4. **The staging link**: Vercel gives `develop` its own address automatically, like `freshcatch-git-develop-<team>.vercel.app`. For a tidier one, Settings, Domains, add a domain such as `staging.<yours>` and assign it to the `develop` branch. If preview protection is on, only logged-in team members can open it; keep that on unless you want to share the link.
5. **First staging build**: push `develop` (or press Redeploy on it). The build runs the migrations on the staging database only (it refuses any database not named `freshcatch_staging`, and always refuses `neondb`). Then load the demo data from your own terminal after a host check:
   - `DATABASE_URL` set in that terminal to the staging string, then `npx tsx prisma/seed.ts ep-fragrant --force`, then `npx tsx prisma/seed-demo.ts ep-fragrant --database freshcatch_staging --apply`
   - give an admin a role: `npx tsx prisma/set-admin-role.ts ep-fragrant <email> owner --database freshcatch_staging --apply` (the person signs up on the staging site first)

## Every day

- New feature: `git switch develop`, `git pull`, `git switch -c feature/<name>`. Build and test locally. Push the branch.
- Finished: open a pull request **into `develop`**, and merge it there. Staging rebuilds. Check it on the staging link.
- Go live: open a pull request from `develop` into `main`, read the migration list in it, take a Neon backup (a branch of `neondb`), then merge. Check the live site afterwards.
- A migration is tested twice before it reaches live data: once on dev, once on staging.

## What staging does not do
- It is not a copy of live data. It has demo data, loaded as above.
- Payments, emails and photos behave as on live (simulated or recorded, not sent).
- Preview builds of feature branches are switched off by step 3.
