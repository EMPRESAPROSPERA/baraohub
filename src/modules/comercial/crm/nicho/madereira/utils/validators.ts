export const isValidDeal = (deal: unknown): boolean => {
  if (!deal || typeof deal !== 'object') return false;
  const d = deal as Record<string, unknown>;
  return !!(d.id && d.title && d.funnel_id);
};

export const isValidFunnelId = (funnelId: string): boolean => {
  return !!(funnelId && funnelId.trim() !== '' && funnelId !== 'all');
};
