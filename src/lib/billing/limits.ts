import { supabase } from '../supabase';
import type { Plan } from '@/schema';

export {
  BUSINESS_INCLUDED_EDITORS,
  EDITOR_LIMIT,
  FEATURE_PRO,
  FEATURE_TEAM,
  FREE_STUDY_LIMIT,
  TEAM_MIN_SEATS,
  TRIAL_DAYS,
  businessExtraEditors,
  teamSeats,
} from "./constants.js";
import { EDITOR_LIMIT, FEATURE_TEAM, FREE_STUDY_LIMIT } from "./constants.js";

export async function countActiveStudies(workspaceId: string, cap: number = 100): Promise<number> {
  const { count } = await supabase
    .from('studies')
    .select('*', { count: 'exact', head: true })
    .eq('workspace_id', workspaceId)
    .neq('status', 'archived')
    .neq('is_demo', true)
    .limit(cap);
  
  return Math.min(count || 0, cap);
}

export async function countEditors(workspaceId: string, cap: number = 500): Promise<number> {
  const { count } = await supabase
    .from('workspace_members')
    .select('*', { count: 'exact', head: true })
    .eq('workspace_id', workspaceId)
    .in('role', ['owner', 'editor'])
    .limit(cap);
  
  return count || 0;
}

export async function assertStudySlot(workspaceId: string, plan: Plan): Promise<void> {
  if (plan !== 'free') return;
  const count = await countActiveStudies(workspaceId, FREE_STUDY_LIMIT);
  if (count >= FREE_STUDY_LIMIT) {
    throw new Error(
      `The Free plan includes ${FREE_STUDY_LIMIT} active studies. Upgrade to Researcher for unlimited studies, or archive one.`
    );
  }
}

export async function assertEditorSeat(workspaceId: string, plan: Plan): Promise<void> {
  const limit = EDITOR_LIMIT[plan] ?? EDITOR_LIMIT.free;
  if (!Number.isFinite(limit)) return;
  const count = await countEditors(workspaceId, limit);
  if (count >= limit) {
    throw new Error(
      'Adding more editors needs the Team or Business plan. Members who watch and discuss are always free.'
    );
  }
}

export function assertPaid(plan: Plan, feature: string): void {
  if (plan !== 'free') return;
  throw new Error(
    `${feature} are part of Researcher. Upgrade in Plan and billing to use them.`
  );
}
