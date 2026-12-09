import { useMemo, useState } from "react";
import { Sparkles, Loader2, RefreshCw, Target, MessageSquareQuote } from "lucide-react";
import { auth } from "../firebase";
import { calcularEconomia } from "../lib/economiaEnergia";
import { chaveRaioXIa, type RaioXIa } from "../lib/raioXIa";

const fmt = (n: number) => n.toLocaleString("pt-BR");
const reais = (n: number) => `R$ ${fmt(n)}`;
const faixaR = (f: { min: number; max: number }) => (f.min === f.max ? reais(f.min) : `${reais(f.min)} a ${reais(f.max)}`);
const pct = (f: { min: number; max: number }) => (f.min === f.max ? `${f.min}%` : `${f.min}% a ${f.max}%`);
const CONF: Record<RaioXIa["confianca"], string> = { alta: "Confiança alta", media: "Confiança média", baixa: "Confiança baixa" };

// Resultados já obtidos nesta sessão (evita nova chamada ao reabrir o card).
const memoria = new Map<string, RaioXIa>();

export default function RaioXIaCard({ place, uf }: { place: any; uf?: string | null }) {
  const chave = useMemo(() => chaveRaioXIa(place || {}), [place]);
  const [r, setR] = useState<RaioXIa | null>(() => memoria.get(chave) ?? null);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState("");
  const e = useMemo(() => (r ? calcularEconomia(r.kwhMin, r.kwhMax, uf ?? place?.estado) : null), [r, uf, place]);

  const gerar = async (refazer = false) => {
    setCarregando(true);
    setErro("");
    try {
      const user = auth.currentUser;
      if (!user) throw new Error("Faça login novamente para gerar o Raio-X.");
      const resp = await fetch("/api/energia/raio-x-ia", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${await user.getIdToken()}` },
        body: JSON.stringify({
          chave, refazer,
          nome: place?.nome, categoria: place?.categoria, tipos: place?.types, endereco: place?.endereco,
          cidade: place?.cidade, estado: uf ?? place?.estado, website: place?.website, priceLevel: place?.priceLevel,
          avaliacoes: place?.avaliacoes, nota: place?.nota ?? undefined, aberto24h: place?.aberto24h,
          horario: place?.horasSemanais ? `${place.horasSemanais}h por semana em ${place.diasSemana ?? "?"} dias` : undefined,
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data?.resultado) throw new Error(data?.error || "Não foi possível gerar o Raio-X agora.");
      memoria.set(chave, data.resultado);
      setR(data.resultado);
    } catch (err: any) {
      setErro(err?.message || "Não foi possível gerar o Raio-X agora.");
    } finally {
      setCarregando(false);
    }
  };

  if (!r) {
    return (
      <div className="space-y-1.5">
        <button
          type="button"
          onClick={() => gerar(false)}
          disabled={carregando}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-linear-to-r from-[#0A3D2E] to-[#00A86B] px-3 py-2.5 text-[12px] font-extrabold text-white shadow-sm transition hover:brightness-110 disabled:opacity-70"
        >
          {carregando ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          {carregando ? "Analisando o estabelecimento..." : "Raio-X de Precisão IA"}
        </button>
        <p className="text-center text-[10px] text-slate-500">Carga elétrica, consumo real em kWh e argumento técnico para a abordagem</p>
        {erro && <p className="text-center text-[10.5px] font-semibold text-rose-600">{erro}</p>}
      </div>
    );
  }

  return (
    <div className="space-y-2.5 rounded-xl border border-emerald-200/70 bg-emerald-50/40 p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex min-w-0 items-center gap-1 rounded-full border border-emerald-300 bg-white px-2 py-0.5 text-[10px] font-extrabold text-[#0A3D2E]">
          <Sparkles className="h-3 w-3 shrink-0" /> <span className="truncate">Raio-X IA — {r.segmento}</span>
        </span>
        <span className="shrink-0 text-[9.5px] font-bold text-slate-500">{CONF[r.confianca]}</span>
      </div>
      {r.perfilOperacional && <p className="text-[10.5px] leading-snug text-slate-700">{r.perfilOperacional}</p>}

      <div className="rounded-lg border border-emerald-100 bg-white/80 px-2.5 py-1.5">
        <p className="text-[9px] font-extrabold uppercase tracking-wider text-slate-500">Consumo estimado</p>
        <p className="text-sm font-extrabold text-[#0A3D2E]">{fmt(r.kwhMin)} a {fmt(r.kwhMax)} kWh/mês</p>
        {e && <p className="text-[10px] text-slate-600">Fatura estimada: <b>~{faixaR(e.fatura)} / mês</b> · tarifa {e.regiao} R$ {e.tarifa.toFixed(2).replace(".", ",")}/kWh</p>}
      </div>

      {r.cargas.length > 0 && (
        <div className="space-y-1">
          <p className="text-[9px] font-extrabold uppercase tracking-wider text-slate-500">Divisão da carga elétrica</p>
          {r.cargas.map((c) => (
            <div key={c.nome}>
              <div className="flex justify-between text-[10.5px] font-bold text-slate-700"><span>{c.nome}</span><span>{c.percentual}%</span></div>
              <div className="h-1.5 overflow-hidden rounded-full bg-emerald-100"><div className="h-full rounded-full bg-[#00A86B]" style={{ width: `${c.percentual}%` }} /></div>
              {c.detalhe && <p className="text-[9.5px] text-slate-500">{c.detalhe}</p>}
            </div>
          ))}
        </div>
      )}

      {r.pontoCritico && (
        <p className="flex gap-1.5 text-[10.5px] text-slate-700"><Target className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500" /><span><b>Ponto crítico:</b> {r.pontoCritico}</span></p>
      )}

      {e && (
        <div className="space-y-0.5 border-t border-emerald-200/70 pt-2">
          <p className="text-[9px] font-extrabold uppercase tracking-wider text-slate-500">Potencial de economia</p>
          <p className="text-[10.5px] text-slate-700">🌱 Energia por Assinatura ({pct(e.descontoGD)}): <b>~{faixaR(e.gdMensal)} / mês</b></p>
          <p className="text-[10.5px] text-slate-700">☀️ Locação de Usina (10% a 30%): <b>~{faixaR(e.alugLocacaoMensal)} / mês</b></p>
        </div>
      )}

      {r.argumento && (
        <div className="rounded-lg bg-[#0A3D2E] px-2.5 py-2 text-white">
          <p className="mb-0.5 flex items-center gap-1 text-[9px] font-extrabold uppercase tracking-wider text-lime-300"><MessageSquareQuote className="h-3 w-3" /> Argumento para a abordagem</p>
          <p className="text-[10.5px] leading-snug">{r.argumento}</p>
        </div>
      )}

      <div className="flex items-center justify-between gap-2">
        <p className="text-[9px] text-slate-400">Estimativa por IA; confirme com a fatura do cliente.</p>
        <button type="button" onClick={() => gerar(true)} disabled={carregando} className="inline-flex shrink-0 items-center gap-1 text-[10px] font-bold text-slate-500 hover:text-[#0A3D2E] disabled:opacity-60">
          {carregando ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />} Refazer
        </button>
      </div>
      {erro && <p className="text-[10.5px] font-semibold text-rose-600">{erro}</p>}
    </div>
  );
}
