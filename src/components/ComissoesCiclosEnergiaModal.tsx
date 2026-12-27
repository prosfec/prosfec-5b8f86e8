import { useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { Dialog, DialogPortal, DialogOverlay, DialogTitle } from "./ui/dialog";
import { Button } from "./ui/button";
import { CICLOS_SOLARES, NOMES_CICLOS, cicloDoLead, dataPagamentoAtual, formatarDiaPagamento, liberadoHoje, proximaJanela, resumoComissoes, type CicloSolar, type LeadComissaoSolar } from "../lib/calendarioComissaoEnergia";

type Pedido = { id: string; origem?: string; cicloPagamento?: string; valor: number; status: string; dataSolicitacao: string; dataPagamento?: string };
const dinheiro = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export default function ComissoesCiclosEnergiaModal({ leads, pedidos, onClose, onSolicitar, submitting, hoje = new Date(), variante = "vendas" }: {
  leads: LeadComissaoSolar[]; pedidos: Pedido[]; onClose: () => void;
  onSolicitar: (ciclo: CicloSolar, pix: string) => Promise<boolean>; submitting: boolean; hoje?: Date; variante?: "vendas" | "rede";
}) {
  const rede = variante === "rede";
  const titulo = rede ? "Comissões e Ciclos da Rede — Bônus de 5%" : "Comissões e Ciclos — Prosfec Energy";
  const origem = rede ? "energia_rede" : "energia_solar";
  const historico = pedidos.filter(p => p.origem === origem);
  const [selecionado, setSelecionado] = useState<CicloSolar | null>(null);
  const [pix, setPix] = useState("");
  const resumo = resumoComissoes(leads, hoje);
  return <Dialog open onOpenChange={open => { if (!open && !submitting) onClose(); }}>
    <DialogPortal><DialogOverlay className="z-[100]" />
      <DialogPrimitive.Content aria-describedby={undefined} className="fixed left-1/2 top-1/2 z-[101] flex max-h-[92dvh] w-[94vw] max-w-4xl -translate-x-1/2 -translate-y-1/2 flex-col rounded-2xl border border-energy-portal-line bg-energy-portal-surface text-energy-portal-ink shadow-xl">
        <header className="flex items-center justify-between gap-3 border-b border-energy-portal-line p-4">
          <DialogTitle>{titulo}</DialogTitle>
          <Button variant="ghost" size="icon" aria-label={rede ? "Fechar Comissões e Ciclos da Rede" : "Fechar Comissões e Ciclos"} disabled={submitting} onClick={onClose}><X className="size-5" /></Button>
        </header>
        <div className="overflow-y-auto p-4 space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {[[rede ? "Total de bônus gerado" : "Total de comissões", resumo.total], ["Já recebido", resumo.recebido], ["Em solicitação", resumo.solicitado], ["Liberado hoje", resumo.liberado], ["Próximas datas", resumo.aguardando], ["Saldo a solicitar", resumo.acumulado]].map(([nome, valor]) => <div key={nome} className="rounded-xl bg-energy-portal-soft p-3 min-w-0"><p className="text-xs text-energy-portal-muted">{nome}</p><p className="font-bold tabular-nums break-words">{dinheiro(Number(valor))}</p></div>)}
          </div>
          {CICLOS_SOLARES.map(ciclo => {
            const lista = leads.filter(l => l.status === "concluido" && cicloDoLead(l) === ciclo && Number(l.comissaoParceiro) > 0);
            const saldo = resumoComissoes(lista, hoje);
            const abertos = lista.filter(l => (l.comissaoStatus || "acumulada") === "acumulada");
            const datas = abertos.map(l => dataPagamentoAtual(l, hoje)).filter((d): d is Date => !!d).sort((a, b) => a.getTime() - b.getTime());
            const proximo = datas[0] || proximaJanela(ciclo, hoje);
            return <section key={ciclo} className="rounded-xl border border-energy-portal-line p-3 space-y-3" aria-label={`Ciclo ${NOMES_CICLOS[ciclo]}`}>
              <div className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto] gap-3">
                <div><h3 className="font-bold">{NOMES_CICLOS[ciclo]}</h3><p className="text-xs text-energy-portal-muted">{ciclo === "semanal" ? "Segunda a sexta → sexta-feira seguinte" : ciclo === "quinzenal" ? "Dias 1–15 → dia 20; dias 16–fim → dia 5 seguinte" : "Fechamento dia 10 → pagamento dia 25"}</p><p className="text-sm mt-1">Próximo pagamento: {formatarDiaPagamento(proximo)}</p></div>
                <div className="text-sm"><p>Saldo: <strong>{dinheiro(saldo.acumulado)}</strong></p><p>Liberado hoje: <strong>{dinheiro(saldo.liberado)}</strong></p><p>Em solicitação: {dinheiro(saldo.solicitado)}</p></div>
              </div>
              <Button disabled={saldo.liberado <= 0 || submitting} onClick={() => setSelecionado(ciclo)}>Solicitar saque {NOMES_CICLOS[ciclo]}</Button>
              {selecionado === ciclo && saldo.liberado > 0 && <form className="flex flex-wrap gap-2" onSubmit={async e => { e.preventDefault(); if (await onSolicitar(ciclo, pix)) { setSelecionado(null); setPix(""); } }}>
                <input aria-label={`Chave PIX ${NOMES_CICLOS[ciclo]}`} required value={pix} onChange={e => setPix(e.target.value)} className="min-w-0 flex-1 rounded-lg border border-energy-portal-line bg-energy-portal-surface p-2 text-sm" placeholder="Sua chave PIX" />
                <Button type="submit" disabled={submitting || !pix.trim()}>{submitting ? "Enviando..." : "Confirmar saque"}</Button>
              </form>}
              <details><summary className="cursor-pointer text-sm">Contratos do ciclo ({lista.length})</summary><div className="space-y-2 mt-2">{lista.map(l => <div key={l.id} className="rounded-lg bg-energy-portal-soft p-2 text-xs"><p className="font-semibold break-words">{l.nomeEmpresa || "Contrato"} — {dinheiro(Number(l.comissaoParceiro))}</p><p>{l.comissaoStatus === "paga" ? "Pago" : l.comissaoStatus === "solicitada" ? "Saque solicitado" : liberadoHoje(l, hoje) ? "Liberado hoje" : `Aguardando ${dataPagamentoAtual(l, hoje) ? formatarDiaPagamento(dataPagamentoAtual(l, hoje)!) : "conferência da Mesa"}`}</p></div>)}</div></details>
            </section>;
          })}
          <p className="text-xs text-energy-portal-muted">{rede ? "Aqui entram somente os bônus de 5% dos contratos fechados pelos seus representantes diretos. " : ""}Saques somente na data exata. Sem solicitação, o saldo passa à próxima janela do mesmo ciclo. A Mesa mantém a liquidação manual.</p>
          <section><h3 className="font-bold mb-2">{rede ? "Histórico de saques da rede" : "Histórico de saques"}</h3>{historico.length === 0 ? <p className="text-sm text-energy-portal-muted">{rede ? "Nenhum saque de bônus de rede solicitado." : "Nenhum saque solar solicitado."}</p> : historico.map(p => <div key={p.id} className="border-b border-energy-portal-line py-2 text-sm"><p>{NOMES_CICLOS[p.cicloPagamento as CicloSolar] || "Mensal"} — {dinheiro(p.valor)} — {p.status === "pago" ? "Pago" : p.status === "recusado" ? "Recusado" : "Pendente"}</p><p className="text-xs text-energy-portal-muted">Solicitado: {new Date(p.dataSolicitacao).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}{p.dataPagamento && ` • Pago: ${new Date(p.dataPagamento).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })}`}</p></div>)}</section>
        </div>
      </DialogPrimitive.Content>
    </DialogPortal>
  </Dialog>;
}