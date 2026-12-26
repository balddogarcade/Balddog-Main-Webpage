/**
 * Pure helpers for merging created and contributed bounty IDs in the "My Bounties" filter.
 */
export function mergeUserBountyIds(
  createdIds: readonly string[],
  contributedIds: readonly string[]
): string[] {
  const unique = new Set<string>();
  for (const id of createdIds) {
    if (id && id.trim()) unique.add(id.trim());
  }
  for (const id of contributedIds) {
    if (id && id.trim()) unique.add(id.trim());
  }
  return Array.from(unique);
}

export function formatBountyStatusLabel(
  status: "active" | "settled" | "expired",
  isEn: boolean
): string {
  switch (status) {
    case "active":
      return isEn ? "Active" : "Activo";
    case "settled":
      return isEn ? "Claimed" : "Reclamado";
    case "expired":
      return isEn ? "Expired" : "Expirado";
  }
}
