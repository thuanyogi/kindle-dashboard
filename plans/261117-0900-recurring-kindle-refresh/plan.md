# Recurring Kindle refresh

Status: device activation and first scheduled sleeping refresh verified on 17/11 at09:25; next due +240min recorded. Automatic redraw distortion reported; grayscale conversion helper passes host checks, staged and hash-verified; USB ejected, KUAL reload and physical confirmation pending. Later four-hour run and reboot remain unverified.

Outcome: fetch and display the latest dashboard every 240 minutes while preserving reading; automatically resume after reboot. Vocabulary remains selected daily on Vercel.
Constraints: preserve existing downloaded image, configuration and runtime evidence; Wi-Fi must turn off after downloads; native powerd suspend only; never stop framework or force suspend. Avoid writing to user storage while USB Drive owns it.
Non-goals: website redesign, Notion schema changes, replacing existing downloader, battery-life claims.

1. Preserve and correlate successful one-shot run at17:24 on16/11 with stored image; verify current server date.
2. Implement event-driven recurring scheduler using the proven repeated-readyToSuspend alarm handling, a bounded download helper, durable next due time, KUAL enable/disable/status and an Upstart startup job.
3. Test schedule recurrence, retries, early/manual waking, active reading, USB unavailability, singleton and installation rollback; review before staging.
4. Stage exact verified files, safely eject. Device-side enable installs startup job and starts scheduler; collect activation/first-run evidence without treating staging as activation.

Acceptance: first sleeping download succeeds; next due advances by240minutes and alarm remains armed; fresh diagnostics show scheduler running and startup job installed. Verify a later4hour run and reboot separately. Until then report those limits.
Rollback: KUAL disable removes enabled flag and stops only kindle-dashboard service; original manual sync remains available; no books or existing linkss files are replaced by installation.
