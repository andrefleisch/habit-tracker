import { useEffect, useMemo, useState } from "react";
import {
  Habito,
  criarHabito,
  listarHabitos,
  checkHabito,
  statsHabito,
  Stats,
  descheckHabito,
  deletarHabito,
} from "./api";

function hojeLocalISO() {
  const d = new Date();
  const ano = d.getFullYear();
  const mes = String(d.getMonth() + 1).padStart(2, "0");
  const dia = String(d.getDate()).padStart(2, "0");
  return `${ano}-${mes}-${dia}`;
}

export default function App() {
  const [habitos, setHabitos] = useState<Habito[]>([]);
  const [nome, setNome] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [carregando, setCarregando] = useState(false);

  const [habitoAtivoId, setHabitoAtivoId] = useState<number | null>(null);
  const [diasJanela, setDiasJanela] = useState(30);
  const [stats, setStats] = useState<Stats | null>(null);

  const [diaParaCheck, setDiaParaCheck] = useState<string>(hojeLocalISO());

  async function carregarHabitos() {
    setErro(null);
    const data = await listarHabitos();
    setHabitos(data);

    // garante que o hábito ativo sempre exista (ou vira null)
    if (data.length === 0) {
      setHabitoAtivoId(null);
    } else if (habitoAtivoId === null || !data.find((h) => h.id === habitoAtivoId)) {
      setHabitoAtivoId(data[0].id);
    }
  }

  async function carregarStats(id: number) {
    setErro(null);
    const s = await statsHabito(id, diasJanela);
    setStats(s);
  }

  useEffect(() => {
    carregarHabitos().catch((e) => setErro(String(e.message ?? e)));
  }, []);

  useEffect(() => {
    if (habitoAtivoId !== null) {
      carregarStats(habitoAtivoId).catch((e) => setErro(String(e.message ?? e)));
    } else {
      setStats(null);
    }
  }, [habitoAtivoId, diasJanela]);

  async function onCriar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    setCarregando(true);
    try {
      const n = nome.trim();
      if (!n) {
        setErro("Nome é obrigatório");
        return;
      }
      await criarHabito(n);
      setNome("");
      await carregarHabitos();
    } catch (e: any) {
      setErro(e.message ?? "Erro");
    } finally {
      setCarregando(false);
    }
  }

  const habitoAtivo = useMemo(
    () => habitos.find((h) => h.id === habitoAtivoId) ?? null,
    [habitos, habitoAtivoId]
  );

  async function onCheckHoje() {
    if (!habitoAtivo) return;
    setErro(null);
    try {
      await checkHabito(habitoAtivo.id); // body {}
      await carregarStats(habitoAtivo.id);
      setDiaParaCheck(hojeLocalISO());
    } catch (e: any) {
      setErro(e.message ?? "Erro");
    }
  }

  async function onCheckDiaEscolhido() {
    if (!habitoAtivo) return;
    setErro(null);

    if (!/^\d{4}-\d{2}-\d{2}$/.test(diaParaCheck)) {
      setErro("Dia inválido (use YYYY-MM-DD)");
      return;
    }

    try {
      await checkHabito(habitoAtivo.id, diaParaCheck);
      await carregarStats(habitoAtivo.id);
    } catch (e: any) {
      setErro(e.message ?? "Erro");
    }
  }

  async function onDescheckDia() {
    if (!habitoAtivo) return;
    setErro(null);

    if (!/^\d{4}-\d{2}-\d{2}$/.test(diaParaCheck)) {
      setErro("Dia inválido (use YYYY-MM-DD)");
      return;
    }

    try {
      await descheckHabito(habitoAtivo.id, diaParaCheck);
      await carregarStats(habitoAtivo.id);
    } catch (e: any) {
      setErro(e.message ?? "Erro");
    }
  }

  async function onDeletarHabitoAtivo() {
    if (!habitoAtivo) return;
    setErro(null);

    const ok = window.confirm(`Deletar o hábito "${habitoAtivo.nome}"?`);
    if (!ok) return;

    setCarregando(true);
    try {
      await deletarHabito(habitoAtivo.id);
      setStats(null);
      setHabitoAtivoId(null);
      await carregarHabitos();
    } catch (e: any) {
      setErro(e.message ?? "Erro");
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div style={{ fontFamily: "system-ui", width: "100%"}}>
      <div style={{ padding: 20, borderRadius: 12, border: "1px solid rgba(255,255,255,0.15)" }}>
        <h1>Habit Tracker</h1>

        <form onSubmit={onCriar} style={{ display: "flex", gap: 8 }}>
          <input
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            placeholder="Novo hábito (ex: Ler)"
            style={{ flex: 1, padding: 10 }}
          />
          <button disabled={carregando || nome.trim() === ""} style={{ padding: 10 }}>
            {carregando ? "Criando..." : "Criar"}
          </button>
        </form>

        {erro && (
          <p style={{ marginTop: 12 }}>
            <b>Erro:</b> {erro}
          </p>
        )}

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, marginTop: 24 }}>
          <div>
            <h2>Hábitos</h2>
            {habitos.length === 0 ? (
              <p>Nenhum hábito ainda.</p>
            ) : (
              <ul style={{ paddingLeft: 18 }}>
                {habitos.map((h) => (
                  <li key={h.id} style={{ marginBottom: 6 }}>
                    <button
                      onClick={() => setHabitoAtivoId(h.id)}
                      style={{
                        border: "none",
                        background: "transparent",
                        cursor: "pointer",
                        padding: 0,
                        textDecoration: habitoAtivoId === h.id ? "underline" : "none",
                        fontWeight: habitoAtivoId === h.id ? 700 : 400,
                      }}
                    >
                      #{h.id} — {h.nome}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <h2>Detalhes</h2>

            {!habitoAtivo ? (
              <p>Selecione um hábito.</p>
            ) : (
              <>
                <p>
                  <b>Selecionado:</b> #{habitoAtivo.id} — {habitoAtivo.nome}
                </p>

                <button
                  onClick={onDeletarHabitoAtivo}
                  disabled={carregando}
                  style={{ padding: 10 }}
                >
                  Deletar hábito
                </button>

                <div style={{ marginTop: 12, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  <label>
                    Dia:
                    <input
                      type="date"
                      value={diaParaCheck}
                      onChange={(e) => setDiaParaCheck(e.target.value)}
                      style={{ marginLeft: 8, padding: 8 }}
                    />
                  </label>

                  <button onClick={onCheckDiaEscolhido} style={{ padding: 10 }}>
                    Check (dia escolhido)
                  </button>

                  <button onClick={onCheckHoje} style={{ padding: 10 }}>
                    Check hoje
                  </button>

                  <button onClick={onDescheckDia} style={{ padding: 10 }}>
                    Remover check
                  </button>
                </div>

                <div style={{ marginTop: 16, display: "flex", gap: 8, alignItems: "center" }}>
                  <label>
                    Janela (dias):
                    <input
                      type="number"
                      min={1}
                      max={365}
                      value={diasJanela}
                      onChange={(e) => setDiasJanela(Number(e.target.value))}
                      style={{ marginLeft: 8, padding: 8, width: 100 }}
                    />
                  </label>
                </div>

                <div style={{ marginTop: 16 }}>
                  <h3>Stats</h3>
                  {!stats ? (
                    <p>Carregando…</p>
                  ) : (
                    <ul style={{ paddingLeft: 18 }}>
                      <li>
                        <b>Consistência:</b> {(stats.consistencia * 100).toFixed(1)}% (
                        {stats.checksPeriodo}/{stats.diasConsistencia})
                      </li>
                      <li>
                        <b>Streak atual:</b> {stats.streakAtual}
                      </li>
                      <li>
                        <b>Melhor streak:</b> {stats.melhorStreak}
                      </li>
                    </ul>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
