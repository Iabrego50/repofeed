import { DEFAULT_VARIANT, LANDING_VARIANTS } from "../pages/landing/variants";

export type RouteMeta = {
  title: string;
  description: string;
  robots?: string;
};

const DEFAULT_TITLE = DEFAULT_VARIANT.metaTitle;
const DEFAULT_DESCRIPTION = DEFAULT_VARIANT.metaDescription;

export const DEFAULT_ROUTE_META: RouteMeta = {
  title: DEFAULT_TITLE,
  description: DEFAULT_DESCRIPTION,
};

const EXACT: Record<string, RouteMeta> = {
  "/": {
    title: "Welcome — Oh Snap!",
    description: "Research, as a feed: a short story of how Oh Snap! turns raw research into a shared channel of insight scenes.",
  },
  "/landing": DEFAULT_ROUTE_META,
  // Ad landing pages share the home page's content, so search engines are pointed at "/" only.
  ...Object.fromEntries(
    LANDING_VARIANTS.map((v) => [`/for/${v.slug}`, { title: v.metaTitle, description: v.metaDescription, robots: "noindex,follow" }]),
  ),
  "/demo": {
    title: "Demo — Oh Snap!",
    description: "Watch a sample research feed and see how cited insight scenes work.",
  },
  "/demo/deck": {
    title: "Sample readout deck | Oh Snap!",
    description: "Generate a sample research readout deck from the demo study and download it as PowerPoint.",
  },
  "/demo/insights": {
    title: "Insights demo — Oh Snap!",
    description: "See how Oh Snap! shows who watched research scenes and where they pushed back.",
  },
  "/demo/explore": {
    title: "Explore demo — Oh Snap!",
    description: "Search a sample research study by topic or keyword, or ask a question and see which insights answer it.",
  },
  "/help": {
    title: "Help — Oh Snap!",
    description: "Guides for building studies, sharing scenes, reading Insights and managing your workspace.",
  },
  "/signin": {
    title: "Sign in — Oh Snap!",
    description: "Sign in to Oh Snap! with a magic link to get back to your research feed.",
  },
  "/login": {
    title: "Sign in — Oh Snap!",
    description: "Sign in to Oh Snap! with a magic link to get back to your research feed.",
  },
  "/auth": {
    title: "Sign in — Oh Snap!",
    description: "Sign in to Oh Snap! with a magic link to get back to your research feed.",
  },
  "/auth/callback": {
    title: "Signing you in — Oh Snap!",
    description: "Finishing sign-in to Oh Snap!.",
    robots: "noindex",
  },
  "/auth/confirm": {
    title: "Confirming your email — Oh Snap!",
    description: "Confirming your email so you can sign in to Oh Snap! on this device.",
    robots: "noindex",
  },
  "/terms": {
    title: "Terms of Service — Oh Snap!",
    description: "The terms for using Oh Snap!, including accounts, billing and acceptable use.",
  },
  "/privacy": {
    title: "Privacy Policy — Oh Snap!",
    description: "How Oh Snap! collects, uses and stores account, research and billing data.",
  },
  "/welcome": {
    title: "Welcome — Oh Snap!",
    description: "Research, as a feed: a short story of how Oh Snap! turns raw research into a shared channel of insight scenes.",
    robots: "noindex",
  },
  "/feed": {
    title: "Feed — Oh Snap!",
    description: "Watch research scenes from your workspace.",
    robots: "noindex",
  },
  "/home": {
    title: "Channels — Oh Snap!",
    description: "Pick a division channel to scroll research insight scenes.",
    robots: "noindex",
  },
  "/explore": {
    title: "Explore — Oh Snap!",
    description: "Search your research by topic or ask a question and see which insights answer it.",
    robots: "noindex",
  },
  "/studies": {
    title: "Studies — Oh Snap!",
    description: "Your research studies on Oh Snap!.",
    robots: "noindex",
  },
  "/studies/new": {
    title: "New study — Oh Snap!",
    description: "Create a study from research files on Oh Snap!.",
    robots: "noindex",
  },
  "/insights": {
    title: "Insights — Oh Snap!",
    description: "See who watched your research scenes and what they said.",
    robots: "noindex",
  },
  "/insights/deck": {
    title: "Readout deck — Oh Snap!",
    description: "A presentation of your findings, written from your studies.",
    robots: "noindex",
  },
  "/settings": {
    title: "Workspace settings — Oh Snap!",
    description: "Manage members, invites and workspace details.",
    robots: "noindex",
  },
  "/billing": {
    title: "Plan and billing — Oh Snap!",
    description: "Choose a plan and manage your Oh Snap! subscription.",
    robots: "noindex",
  },
  "/admin/analytics": {
    title: "Page not found — Oh Snap!",
    description: "This scene doesn't exist. The link may be old or mistyped.",
    robots: "noindex,nofollow",
  },
};

const PREFIX: Array<{ prefix: string; meta: RouteMeta }> = [
  {
    prefix: "/studies/",
    meta: {
      title: "Study — Oh Snap!",
      description: "Review and publish cited insight scenes from a research study.",
      robots: "noindex",
    },
  },
  {
    prefix: "/invite/",
    meta: {
      title: "Workspace invite — Oh Snap!",
      description: "You've been invited to join a research workspace on Oh Snap!.",
      robots: "noindex",
    },
  },
  {
    prefix: "/s/",
    meta: {
      title: "Shared study — Oh Snap!",
      description: "Watch a shared research feed. No account needed.",
      robots: "noindex",
    },
  },
  {
    prefix: "/share/",
    meta: {
      title: "Shared study — Oh Snap!",
      description: "Watch a shared research feed. No account needed.",
      robots: "noindex",
    },
  },
];

export const NOT_FOUND_META: RouteMeta = {
  title: "Page not found — Oh Snap!",
  description: "This scene doesn't exist. The link may be old or mistyped.",
  robots: "noindex",
};

export function metaForPath(pathname: string): RouteMeta {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (EXACT[path]) return EXACT[path];
  const prefixed = PREFIX.find((entry) => path.startsWith(entry.prefix));
  if (prefixed) return prefixed.meta;
  return NOT_FOUND_META;
}
