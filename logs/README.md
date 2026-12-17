# Claude Session Logs

One file per Claude session working on FreshCatch, grouped in a folder per date, so the history of what was asked, decided and changed stays in the repo. Decisions themselves live in `../DECISION_AUDIT_LOG.md`; session logs link to decision IDs rather than repeating them.

## Layout and naming
```
logs/
  README.md
  TEMPLATE.md
  2026-12-14/
    session-01_requirements-and-plan.md
    session-02_return-and-contest-requirements.md
    session-03_deploy-neon-and-production-smoke-test.md
  2026-12-16/
    session-01_cities-reviews-images-faq-and-fixes.md
  2026-12-17/
    session-01_singapore-jinn-observations-and-deploy.md
  2026-12-18/
    session-01_tickets-customers-cooking-box-and-submission-day.md
  evals/
    jinn-evals-<date>-<mode>.md   (reports written by npm run evals)
```
- Folder: the date the session ended (`YYYY-MM-DD`). A session that spans midnight is filed under its end date and says so in its header (the 2026-12-16 session began on 2026-12-15). Exception: session 03 of 2026-12-14 ran past midnight and stays with that day's other sessions.
- File: `session-NN_short-topic.md`, numbered per day from 01.

## What to record
- Goal of the session and who asked.
- What was done (files created/changed, commands run, tests and results).
- Decisions made (IDs from the audit log).
- Open questions and the next step.
- Problems hit and how they were resolved.

## Rules
- Add the log at the end of every session; append, never rewrite history.
- No secrets, API keys, passwords or personal data in logs.
- Report outcomes faithfully, including failed tests and skipped steps.

Use `TEMPLATE.md` to start a new log.
