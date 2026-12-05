import { useEffect, useMemo, useState } from "react";
import { collection, getDocs, query, where } from "firebase/firestore";
import { Copy, MessageCircle, Network, Users, Zap, Wallet } from "lucide-react";
import { toast } from "sonner";
import { db } from "../firebase";
import { formatCurrencyBRL } from "../utils";
import { isRepresentanteComercial } from "./ContratoParceriaComercialEnergia";

interface Props { parceiroId: string }

interface Representante { id: string; nome: string; whatsapp: string; dataCriacao: string }
interface BonusLead {
  id: string; parceiroId: string; parceiroNome: string; cliente: string; usina: string;
  kwh: number; bonus: number; status: string; data: string;
}

const dataBR = (iso: string) => { const d = new Date(iso); return isNaN(d.getTime()) ? "—" : d.toLocaleDateString("pt-BR"); };

export default function MinhaRedeEnergia({ parceiroId }: Props) {
  const [reps, setReps] = useState<Representante[]>([]);
  const [bonus, setBonus] = useState<BonusLead[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [link, setLink] = useState("");

  useEffect(() => { setLink(`${window.location.origin}/representantecomercial?ref=${parceiroId}`); }, [parceiroId]);

  useEffect(() => {
    let ativo = true;
    (async () => {
      try {
        const [snapReps, snapLeads] = await Promise.all([
          getDocs(query(collection(db, "parceiros"), where("parentPartnerId", "==", parceiroId))),
          getDocs(query(collection(db, "leads_energia"), where("patrocinadorId", "==", parceiroId))),
        ]);
        if (!ativo) return;
        setReps(snapReps.docs
          .map(d => ({ ...(d.data() as Record<string, unknown>), id: d.id }) as Record<string, unknown> & { id: string })
          .filter(p => isRepresentanteComercial(String(p["plano"] || "")))
          .map(p => ({ id: p.id, nome: String(p["nome"] || "—"), whatsapp: String(p["whatsapp"] || ""), dataCriacao: String(p["dataCriacao"] || "") })));
        setBonus(snapLeads.docs.map(d => {
          const l = d.data() as Record<string, unknown>;
          const empresas = Array.isArray(l["empresasFechamento"]) ? (l["empresasFechamento"] as string[]).join(" + ") : "";
          return {
            id: d.id, parceiroId: String(l["parceiroId"] || ""), parceiroNome: String(l["parceiroNome"] || "—"),
            cliente: String(l["nomeEmpresa"] || (l["ficha"] as Record<string, unknown> | undefined)?.["nomeCompleto"] || "—"),
            usina: String(l["usinaFechamento"] || empresas || "—"), kwh: Number(l["consumoKwhMes"]) || 0,
            bonus: Number(l["comissaoPatrocinador"]) || 0, status: String(l["comissaoPatrocinadorStatus"] || "acumulada"),
            data: String(l["fechadoEm"] || ""),
          };
        }).filter(b => b.bonus > 0).sort((a, b) => b.data.localeCompare(a.data)));
      } catch (e) {
        console.error("Erro ao carregar Minha Rede:", e);
        toast.error("Não foi possível carregar sua rede agora.");
      } finally { if (ativo) setCarregando(false); }
    })();
    return () => { ativo = false; };
  }, [parceiroId]);

  const totais = useMemo(() => ({
    kwh: bonus.reduce((a, b) => a + b.kwh, 0),
    aReceber: bonus.filter(b => b.status !== "paga").reduce((a, b) => a + b.bonus, 0),
    pago: bonus.filter(b => b.status === "paga").reduce((a, b) => a + b.bonus, 0),
  }), [bonus]);

  const porRep = (id: string) => {
    const itens = bonus.filter(b => b.parceiroId === id);
    return { contratos: itens.length, kwh: itens.reduce((a, b) => a + b.kwh, 0), bonus: itens.reduce((a, b) => a + b.bonus, 0) };
  };

  const copiar = async () => {
    try { await navigator.clipboard.writeText(link); toast.success("Link copiado!"); } catch { toast.error("Não foi possível copiar o link."); }
  };
  const mensagem = encodeURIComponent(`Olá! Sou parceiro da PROSFEC Energy e quero te convidar para ser Representante Comercial de energia solar: sem taxa de adesão e com comissão sobre cada contrato. Faça seu cadastro: ${link}`);

  return (
    <div className="space-y-5 text-left max-w-6xl mx-auto">
      <div className="rounded-2xl bg-linear-to-br from-emerald-900 to-emerald-700 text-white p-5 space-y-3">
        <div className="flex items-center gap-2"><Network className="w-5 h-5 text-lime-300" /><h2 className="text-lg font-extrabold">Minha Rede</h2></div>
        <p className="text-sm text-emerald-100">Convide novos Representantes Comerciais. Você recebe <strong className="text-lime-300">5% de bônus</strong> sobre a energia compensada de cada contrato fechado pelos representantes que você cadastrou diretamente.</p>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 sm:flex">
          <input readOnly value={link} aria-label="Seu link de convite" className="min-w-0 flex-1 rounded-lg bg-white/10 border border-white/20 px-3 py-2 text-xs font-mono truncate" />
          <button onClick={copiar} className="shrink-0 inline-flex items-center gap-1.5 rounded-lg bg-lime-400 text-emerald-950 px-3 py-2 text-xs font-extrabold cursor-pointer"><Copy className="w-4 h-4" />Copiar</button>
          <a href={`https://wa.me/?text=${mensagem}`} target="_blank" rel="noreferrer" className="col-span-2 sm:col-span-1 shrink-0 inline-flex items-center justify-center gap-1.5 rounded-lg bg-white/15 border border-white/25 px-3 py-2 text-xs font-extrabold"><MessageCircle className="w-4 h-4" />Enviar no WhatsApp</a>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          { icone: Users, rotulo: "Representantes credenciados", valor: String(reps.length) },
          { icone: Zap, rotulo: "Energia compensada pela rede", valor: `${totais.kwh.toLocaleString("pt-BR")} kWh/mês` },
          { icone: Wallet, rotulo: "Bônus a receber", valor: formatCurrencyBRL(totais.aReceber), extra: totais.pago > 0 ? `Já recebido: ${formatCurrencyBRL(totais.pago)}` : "" },
        ].map(({ icone: Icone, rotulo, valor, extra }) => (
          <div key={rotulo} className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-wide text-slate-500"><Icone className="w-4 h-4 text-emerald-600" />{rotulo}</div>
            <p className="mt-1 text-xl font-extrabold text-slate-900">{carregando ? "…" : valor}</p>
            {extra ? <p className="text-[11px] text-slate-500">{extra}</p> : null}
          </div>
        ))}
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-4">
        <h3 className="text-sm font-extrabold text-slate-900 mb-3">Representantes diretos</h3>
        {carregando ? <p className="text-xs text-slate-500">Carregando…</p> : reps.length === 0 ? (
          <p className="text-xs text-slate-500">Você ainda não cadastrou nenhum representante. Compartilhe seu link acima para começar.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead><tr className="text-left text-[10px] uppercase text-slate-500"><th className="py-2 pr-3">Nome</th><th className="pr-3">WhatsApp</th><th className="pr-3">Credenciado em</th><th className="pr-3">Contratos</th><th className="pr-3">kWh</th><th>Bônus gerado</th></tr></thead>
              <tbody>
                {reps.map(r => { const t = porRep(r.id); return (
                  <tr key={r.id} className="border-t border-slate-100">
                    <td className="py-2 pr-3 font-bold text-slate-800">{r.nome}</td>
                    <td className="pr-3 text-slate-600">{r.whatsapp || "—"}</td>
                    <td className="pr-3 text-slate-600">{dataBR(r.dataCriacao)}</td>
                    <td className="pr-3">{t.contratos}</td>
                    <td className="pr-3">{t.kwh.toLocaleString("pt-BR")}</td>
                    <td className="font-bold text-emerald-700">{formatCurrencyBRL(t.bonus)}</td>
                  </tr>); })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4">
        <h3 className="text-sm font-extrabold text-slate-900 mb-3">Extrato de bônus de rede</h3>
        {carregando ? <p className="text-xs text-slate-500">Carregando…</p> : bonus.length === 0 ? (
          <p className="text-xs text-slate-500">Nenhum bônus ainda. Ele aparece aqui quando um representante seu tiver um contrato concluído pela Mesa.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead><tr className="text-left text-[10px] uppercase text-slate-500"><th className="py-2 pr-3">Data</th><th className="pr-3">Representante</th><th className="pr-3">Cliente</th><th className="pr-3">Usina</th><th className="pr-3">kWh</th><th className="pr-3">Bônus (5%)</th><th>Status</th></tr></thead>
              <tbody>
                {bonus.map(b => (
                  <tr key={b.id} className="border-t border-slate-100">
                    <td className="py-2 pr-3">{dataBR(b.data)}</td>
                    <td className="pr-3 font-bold text-slate-800">{b.parceiroNome}</td>
                    <td className="pr-3 text-slate-600">{b.cliente}</td>
                    <td className="pr-3">{b.usina}</td>
                    <td className="pr-3">{b.kwh.toLocaleString("pt-BR")}</td>
                    <td className="pr-3 font-bold text-emerald-700">{formatCurrencyBRL(b.bonus)}</td>
                    <td><span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${b.status === "paga" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>{b.status === "paga" ? "Pago" : "Acumulado"}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
