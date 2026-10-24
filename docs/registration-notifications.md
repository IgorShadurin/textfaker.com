# Registration Telegram notifications

`TELEGRAM_REGISTRATION_NOTIFICATION_MODE=each_user` is the legacy/default mode
(one message with account details per registration). Set it to `daily_10` for
one aggregate message at 10, 20, 30, ... registrations on each GMT+3 calendar
day. Redeploy after changing the runtime variable. Roll back by setting
`each_user`; no database rollback is necessary. The existing
`TELEGRAM_REGISTRATION_NOTIFICATIONS_ENABLED=false` switch still disables delivery.

The exact aggregate header is `[SITE] 👤 10 Users Registered` (with the current
multiple of ten). It contains no personal account information. The counter uses
the stored registration timestamp, not server timezone or notification time.
A unique user ID and a SQLite transaction prevent duplicate callbacks or
concurrent signups from counting the same registration twice. Counter rows
survive account deletion, restarts and mode changes. Text Brush still excludes
repeat registrations using its existing first-registration identity check.

The additive migration seeds existing accounts, including today's accounts,
without sending old milestones. Back up the persistent SQLite volume before
rollout. Migrations run through the existing `prisma migrate deploy` startup.
Notification delivery remains best effort: a Telegram failure is logged and
does not block sign-in; there is no automatic retry or historical replay.
