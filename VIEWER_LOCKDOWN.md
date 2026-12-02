# Viewer/Guest Lockdown - Escape Routes Audit

## CRITICAL: Share Link & Viewer Experience Must Be FEED-ONLY

Per Isaac's ~10 requests, guests and viewers must NEVER reach researcher areas.

## Escape Routes Found & Status

### ✅ CLOSED - Share Page Logo/Navigation
1. **Logo link to "/"** in regular share header - REMOVED (changed to non-clickable div)
2. **Logo link to "/"** in feed-only header - REMOVED (changed to non-clickable div)
3. **"Go to repofeed.ai" button** in unavailable link - REMOVED

### 🚧 IN PROGRESS - Share Page Researcher Tools
4. **Add to PPT button** in share page - NEEDS REMOVAL for guests
5. **Evidence tab** in side panel - NEEDS REMOVAL for guests (researcher tool)
6. **Discussion/Evidence side panel** in ?view=feed - NEEDS REMOVAL (feed-only = scenes ONLY)
7. **Like/Comment/Check actions** in ?view=feed - NEEDS REMOVAL (feed-only = scenes ONLY)

### 🚧 TODO - Viewer Role Routes (Authenticated Members)
8. **/studio** route - accessible to viewer role, MUST redirect to /feed
9. **/studies** route - accessible to viewer role, MUST redirect to /feed
10. **/studies/new** route - accessible to viewer role, MUST redirect to /feed
11. **/insights** route - accessible to viewer role, MUST redirect to /feed
12. **/insights/deck** route - accessible to viewer role, MUST redirect to /feed
13. **/settings** route - accessible to viewer role, MUST redirect to /feed
14. **/billing** route - accessible to viewer role, MUST redirect to /feed
15. **/admin** routes - accessible to viewer role if was admin, MUST redirect to /feed
16. **Direct URL access** - typing URLs directly must be blocked

### 🚧 TODO - Native App (Capacitor iOS)
17. **Native viewer routes** - audit NATIVE_VIEWER_PATHS constant
18. **Deep links in iOS** - ensure can't escape to researcher areas

## Implementation Plan

### Phase 1: Share Page (IN PROGRESS)
- [x] Remove logo navigation
- [ ] Add feedOnly flag to FeedMode type
- [ ] Update FeedSlide to hide actions in feedOnly mode
- [ ] Update ReelFeed to hide side panel in feedOnly mode
- [ ] Remove Add to PPT for guests on regular share
- [ ] Remove Evidence tab for guests on regular share

### Phase 2: Viewer Role Guards (TODO)
- [ ] Create ViewersOnlyFeed guard component
- [ ] Add guard to ALL researcher routes
- [ ] Update EditorsOnly to redirect viewers
- [ ] Update ResearchersOnly to redirect viewers
- [ ] Test with join code viewer access

### Phase 3: Native App (TODO)
- [ ] Audit NATIVE_VIEWER_PATHS
- [ ] Ensure native viewers can't reach researcher routes
- [ ] Test iOS deep links

## Testing Required

1. ✅ Click logo on share page → nothing happens
2. ✅ Invalid share link → no "Go to" button
3. ⏳ ?view=feed → ONLY scenes, no side panel, no actions
4. ⏳ Regular share → no Add to PPT, no Evidence tab
5. ⏳ Sign in as viewer → type /studio URL → redirected to /feed
6. ⏳ Sign in as viewer → type /studies URL → redirected to /feed
7. ⏳ Join code viewer → can ONLY access /feed
8. ⏳ Native viewer → can ONLY access approved paths

## Code Files to Update

- [x] src/pages/share/page.tsx - logo, buttons
- [x] src/pages/feed/_lib/feed-mode.ts - add feedOnly flag
- [ ] src/pages/feed/_components/reel-feed.tsx - respect feedOnly
- [ ] src/pages/feed/_components/feed-slide.tsx - hide actions in feedOnly
- [ ] src/App.tsx - add ViewersOnlyFeed guard
- [ ] src/components/app-layout.tsx - enforce viewer restrictions
