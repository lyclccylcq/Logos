export const validInvite = (i) =>
  !i.revoked && i.uses < i.maxUses && i.expiresAt > Date.now();
