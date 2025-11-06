// Minimal stub for Negocios hook used by services
export interface Negocio { id: string; title: string; stage: string; value?: number; }
export function useNegocios() {
  return { data: [] as Negocio[], isLoading: false } as any;
}
export default useNegocios;