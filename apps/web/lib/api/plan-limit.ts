import { ApiError } from './api-error';

export const PLAN_LIMIT_RESOURCES = ['documents', 'storageBytes', 'chunks', 'faqEntries'] as const;

export type PlanLimitResource = (typeof PLAN_LIMIT_RESOURCES)[number];

export type PlanLimit = Readonly<{
  resource: PlanLimitResource | undefined;
  used: number;
  limit: number;
}>;

export function readPlanLimit(error: unknown): PlanLimit | undefined {
  if (!(error instanceof ApiError) || error.code !== 'PLAN_LIMIT_REACHED') {
    return undefined;
  }
  const { used, limit, resource } = error.details;
  if (typeof used !== 'number' || typeof limit !== 'number') {
    return undefined;
  }
  if (resource === undefined) {
    return { resource: undefined, used, limit };
  }
  const known = PLAN_LIMIT_RESOURCES.find((candidate) => candidate === resource);
  return known ? { resource: known, used, limit } : undefined;
}
