export type Habito = {
    id: number;
    nome: string;
    data_criacao: string;
  };
  
  export type Stats = {
    diasConsistencia: number;
    checksPeriodo: number;
    consistencia: number;
    streakAtual: number;
    melhorStreak: number;
  };
  
  async function http<T>(path: string, init?: RequestInit): Promise<T> {
    const res = await fetch(path, {
      headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
      ...init,
    });
  
    // 204: sem conteúdo (ex: idempotente)
    if (res.status === 204) return undefined as T;
  
    const text = await res.text();
    const data = text ? JSON.parse(text) : null;
  
    if (!res.ok) {
      const msg = data?.erro ?? `HTTP ${res.status}`;
      throw new Error(msg);
    }
  
    return data as T;
  }
  
  export function listarHabitos() {
    return http<Habito[]>('/api/habitos');
  }
  
  export function criarHabito(nome: string) {
    return http<Habito>('/api/habitos', {
      method: 'POST',
      body: JSON.stringify({ nome }),
    });
  }
  
  export function deletarHabito(id: number) {
    return http<void>(`/api/habitos/${id}`, { method: 'DELETE' });
  }
  
  export function checkHabito(id: number, dia?: string) {
    return http<{ ok?: true; id_habito?: number; dia?: string }>(
      `/api/habitos/${id}/check`,
      {
        method: 'POST',
        body: JSON.stringify(dia ? { dia } : {}),
      },
    );
  }
  
  export function descheckHabito(id: number, dia: string) {
    const q = new URLSearchParams({ dia }).toString();
    return http<void>(`/api/habitos/${id}/check?${q}`, { method: 'DELETE' });
  }
  
  export function statsHabito(id: number, dias = 30) {
    const q = new URLSearchParams({ dias: String(dias) }).toString();
    return http<Stats>(`/api/habitos/${id}/stats?${q}`);
  }
  