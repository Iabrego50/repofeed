-- Allow Business as a paid/lapsed plan. Existing free accounts stay on paid_plan = null.
-- Do not apply from the agent; ops applies when Business checkout prices are ready.

alter table public.workspaces
  drop constraint if exists workspaces_paid_plan_check;

alter table public.workspaces
  add constraint workspaces_paid_plan_check
  check (paid_plan is null or paid_plan in ('pro', 'team', 'business'));

alter table public.workspaces
  drop constraint if exists workspaces_lapsed_plan_check;

alter table public.workspaces
  add constraint workspaces_lapsed_plan_check
  check (lapsed_plan is null or lapsed_plan in ('pro', 'team', 'business'));
