# Live: guest join with no email

Join codes and member watch links use **Supabase Anonymous sign-ins**.
There is no SQL migration that turns this on — it is an Auth setting.

## What to apply on the live project

1. Open the Supabase Dashboard for the production project.
2. Go to **Authentication → Providers → Anonymous**.
3. Enable **Anonymous Sign-Ins**.
4. Save.

Until that is on, `/join` will show an error instead of asking for email
(guest viewing must not fall back to OTP).

## Local / preview

`supabase/config.toml` sets:

```toml
[auth]
enable_anonymous_sign_ins = true
```

Apply that when running `supabase start` / linked previews so guest join works
the same as production after the Dashboard toggle.

## What guests can do

- Redeem a join code → `member` of that workspace only
- Read the feed for that workspace (RLS via membership)
- React / comment as an authenticated member (same as other members)
- Never create workspaces or see editor chrome (`isGuestUser` gates)

Guests are throwaway accounts bound to device storage. Signing out or clearing
storage means they enter the code again as a new guest.
