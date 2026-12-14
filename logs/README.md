# Claude Session Logs

One file per Claude session working on FreshCatch, grouped in a folder per date, so the history of what was asked, decided and changed stays in the repo. Decisions themselves live in `../DECISION_AUDIT_LOG.md`; session logs link to decision IDs rather than repeating them.

## Layout and naming
```
logs/
  README.md
  TEMPLATE.md
  2026-12-14/
    session-01_requirements-and-plan.md
  2026-12-15/
    session-01_<topic>.md
    session-02_<topic>.md
```
- Folder: the date the session ended (`YYYY-MM-DD`). A session that spans midnight is filed under its end date and says so in its header.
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
