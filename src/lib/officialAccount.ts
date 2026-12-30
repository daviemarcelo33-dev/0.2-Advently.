// Shared constants & helpers for the official ADVENTLY account (@_.skilloo._).
// The official account receives an automatic, permanent, hidden follow from
// every registered/signed-in user, and must never appear in a user's visible
// Following list or ordinary following recommendations.

export const OFFICIAL_ACCOUNT_ID = 'curated-advently';
export const OFFICIAL_ACCOUNT_HANDLE = '@_.skilloo._';
export const OFFICIAL_ACCOUNT_NAME = 'ADVENTLY Official';

const RESERVED_OFFICIAL_REFS = new Set([
  'curated-advently',
  '@advently',
  '@_.skilloo._',
  '_.skilloo._',
]);

export function isOfficialAccountRef(
  idOrHandle?: string | null,
  dynamicOfficialId?: string | null
): boolean {
  if (!idOrHandle) return false;
  const normalized = idOrHandle.trim().toLowerCase();
  if (RESERVED_OFFICIAL_REFS.has(normalized)) return true;
  if (dynamicOfficialId && normalized === dynamicOfficialId.trim().toLowerCase()) return true;
  return false;
}

export function filterVisibleFollowingIds(
  ids: string[],
  dynamicOfficialId?: string | null
): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const id of ids) {
    if (!id || seen.has(id)) continue;
    if (isOfficialAccountRef(id, dynamicOfficialId)) continue;
    seen.add(id);
    out.push(id);
  }
  return out;
}
