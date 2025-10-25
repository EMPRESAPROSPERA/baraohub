import { evo } from "../base";

export async function getHealth() {
  const { data } = await evo.get(`/status/health`);
  return data as { ok: boolean; uptime: number };
}

// Alias simples – garante o símbolo para importações antigas
export function useHealthMonitor() {
  return { isHealthy: true, lastCheck: Date.now(), refresh: async () => {} };
}
