# Snap Snacks

An internal research reel viewer and publishing studio. The app lives at the repository root with Vite, React, TypeScript, pnpm and Capacitor. Point the builder at the folder containing package.json. This is a focused replacement UI with its own data model. It does not migrate RepoFeed accounts or studies. Public shares, marketing, billing and previous generation endpoints are excluded.

## Builder

Use Node 22.13+ or Node 24, pnpm 11, install with `pnpm install --frozen-lockfile`, run `pnpm dev`, build with `pnpm build` and serve `dist`. Use HTTPS or localhost. Rewrite unknown application routes to index.html as in vercel.json. Host at the origin root.

- Open / for the executive feed. Scroll over the reel, swipe vertically or use arrow keys. Tap to pause. Search, filter, save or open View insight. Bookmarks are device-local per account. First-time viewers see a short skippable tour. Replay tour is in the profile menu.
- Open /admin directly for Research studio. The viewer has no admin navigation. Select New reels, add study and topic, then import files or paste notes. Review, select and edit before saving drafts or publishing. Click any library row to edit, unpublish or delete. Use Invites to add viewers or researchers. Refresh the viewer or refocus its tab after publishing.
- With both environment variables blank, the builder opens a sample preview. Both pages are available to anyone in preview. Storage is local to this browser and origin. Do not use confidential research here. The quotes and findings are fictional. The silent sample clips are illustrative assets from the original archive.

## Shared internal deployment

1. Create a dedicated Supabase project. Run setup.sql once in the SQL editor. It creates membership and reel tables with row policies and a private video bucket. Existing Snap Snacks databases should run video.sql once instead of setup.sql. Existing databases also need `supabase/migrations/20261229120000_snack_invites_onboarding.sql` for invites and viewer onboarding. Public signup can stay enabled; people without a `snack_members` row still cannot enter.
2. Researchers invite viewers and other researchers from Research studio. Roles come only from the stored invite. You can still add an Auth user by UUID in the SQL editor if needed.

```sql
insert into public.snack_members(id,role)
values ('REPLACE_WITH_AUTH_USER_UUID','viewer')
on conflict(id) do update set role=excluded.role;
```

3. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to the project URL and public client key in the builder before building. Never use a service key. Rebuild web and mobile clients. Both keys must be present. The shared feed starts empty. Preview data stays local.
4. Verify sign-in with separate accounts. A viewer should see published items only and be denied /admin. Upload a draft as a researcher, publish it, open the viewer, then unpublish and refresh. Use private company hosting and approved research data handling practices. Review artwork and clip permissions before distributing. Insight extraction and video generation run only on the server.

## Content

Documents are read in the browser. In a signed-in studio, the extracted text is sent to a server-side model that returns distinct research insights with a title, topic, study, detail and supporting quote when the source has one. Large documents are chunked, merged and deduped. Researchers still review, edit and select insights before saving or publishing. Sample preview keeps AI off and uses a local mock. Supports selectable PDF, DOCX, PPTX, XLSX, text, CSV, VTT and SRT among others. No OCR. Maximum 25 MB per file.

After insights are saved, the studio creates a visual for each reel. `VISUAL_MODE` defaults to `image`: one vertical still from xAI (`grok-imagine-image`, about $0.02/image) using a text-free scene description, stored as `{id}.jpg` in `snap-clips` with `cacheControl` 86400. The feed plays that still with a slow Ken Burns zoom/pan for the reel’s timed duration so ReelStory and auto-advance stay in sync. Set `VISUAL_MODE=video` to keep the previous AI video path (scene prompt, optional frame QA, one regen). Reels that already have a ready video keep playing video. Existing databases need `video.sql` and `stills.sql` (or the matching migrations). Server env vars: `OPENAI_API_KEY`, `XAI_API_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`. Optional: `VISUAL_MODE`, `IMAGE_ENABLED`, `XAI_IMAGE_MODEL`, `OPENAI_TEXT_MODEL`, `XAI_SCENE_MODEL`, `XAI_VISION_MODEL`, `VIDEO_MODEL`, `VIDEO_SECONDS`, `VIDEO_RESOLUTION`, `FFMPEG_BIN`, `CRON_SECRET`. To generate stills for specific reels only (no full backfill): `POST /api/images/generate` with a researcher Bearer token and body `{ "ids": ["<uuid>"] }` (max 25).

For footage, add one finished MP4 up to 60 seconds and 25 MB, preferably vertical H.264 with AAC audio and burned-in captions. The complete file is shared with authorized viewers on publication. Trim and redact before import. No automatic video editing or transcription. Confirm consent and accuracy before publishing.

## Mobile viewer

This archive includes the iOS Xcode and Android Studio projects, branded launch assets and the web builder project. The native projects have been generated already. The test build uses sample content and local storage per installation. It does not sync with the private browser preview. Use the same approved Supabase project in each build to share published reels and discussions. No private keys are included.

1. From the repository root install with `pnpm install --frozen-lockfile`. Use Node 22.13 or later and pnpm 11. For preview leave the Supabase settings empty.
2. Run `pnpm mobile:sync` to build the viewer and synchronize both projects, or use `pnpm ios:sync` or `pnpm android:sync` for one platform. These commands refresh local dependency paths. The mobile build excludes the researcher interface. Use `pnpm build` for the web version with Research studio.
3. For iPhone, on macOS with Xcode, use `pnpm exec cap open ios`. Select the App target, choose your signing team and a bundle identifier registered to your team. Resolve Swift packages and run on the selected device. An Apple distribution account and signing are needed for TestFlight. The Xcode project has not been compiled here.
4. For Android use JDK 21 and Android SDK 36 with build tools 35.0.0. Run `pnpm exec cap open android` or run `./gradlew assembleDebug` in android. The separate test APK uses a development signature. Replace the example ID com.snapfinance.snacks with an approved identifier and configure company signing before distributing. A new debug signing key may require uninstalling a previous test copy, which removes its local data.

## Verification

Run `pnpm lint`, `pnpm test` and `pnpm build`. The local PostgreSQL test uses mock Auth and Storage schemas to exercise row policies. Verify against your actual Supabase project before rollout.

## Reel discussions

Each published reel has a discussion. Use the comments button on mobile. Choose Note, Question or Action, or reply in a thread. Enter sends and Shift+Enter inserts a line break. Select a reaction again to remove it. Deleting a parent keeps other people's replies. Search still lists reels and filters by topic.

The preview uses fictional comments and browser storage. Shared discussions refresh every ten seconds when the page is visible. New installations run setup.sql only. For databases already using the previous Snap Snacks setup, run discussion.sql once instead. Populate snack_members.display_name for recognizable bylines. If left empty, the database supplies a short member label. Display names are captured when a comment is posted.

Research studio has a Responses view of every note, question, action, reply, and reaction. Researchers can filter, search, reply, mark a thread handled, and export CSV. Existing databases need `responses.sql` once so researchers can read draft-reel discussion and mark threads handled.

## Invites, passwords, and viewer onboarding

Researchers create invites in Research studio. Viewer invites need an email and display name. Researcher invites can be emailed or copied as a special `/invite?token=…` link. The token is stored hashed, expires in 7 days, works once, and can be revoked. Accepting the link sets a password, creates or links the Auth user, and writes `snack_members` from the invite record. Viewers then see the Snap Snacks viewer tour; researchers go straight to `/admin`. Sign-in includes Forgot password.

Invite email uses Resend so the message can carry Snap Snacks branding and the single-use link. Password reset uses Supabase Auth recovery mail. Sample preview mocks invites and shows the tour once per device, with Reset preview tour in the profile menu.

Server env: `RESEND_API_KEY`. Optional: `RESEND_FROM`, `APP_URL`. In Supabase Auth, set the Site URL to the deployed origin and allow redirect URLs for `/`, `/admin`, `/invite`, `/reset-password`, localhost, and Vercel preview hosts.

## Segments and comments

Segments come from the Topic field on each published reel. Select All to return to the complete list. Use the pills above the centered player to change segments. On small screens, scroll the pills horizontally. Open Search for the list of matching reels. The Comments button shows the current discussion count and opens a side drawer on desktop or a bottom sheet on phones. Closing it preserves the current segment and reel.
