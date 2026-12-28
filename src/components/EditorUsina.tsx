import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Plus, Trash2, X, Save, Loader2, Zap } from "lucide-react";
import { Button } from "./ui/button";
import { DISTRIBUIDORAS, type Disponibilidade, type DistribuidoraId } from "../lib/catalogoUsinas";
import { ROTULO_CICLO, type CicloPagamentoEnergia } from "../lib/comissoesEnergia";
import type { ConfigUsina, AtendimentoUsina, FaixaDesconto } from "../lib/configuracaoUsinas";

function Campo({ rotulo, valor, onChange, numero = false, max = 10000 }: { rotulo: string; valor: string | number; onChange: (v: string) => void; numero?: boolean; max?: number }) {
  return <label>{rotulo}<input required type={numero ? "number" : "text"} min={numero ? 0 : undefined} step={numero ? "any" : undefined} maxLength={max} value={Number.isNaN(valor) ? "" : valor} onChange={e => onChange(e.target.value)} /></label>;
}
function CampoOpcional({ rotulo, valor, onChange }: { rotulo: string; valor: number | undefined; onChange: (v: number | undefined) => void }) {
  return <label>{rotulo}<input type="number" min={0} max={99.99} step="any" placeholder="Não oferece" value={valor ?? ""} onChange={e => onChange(e.target.value === "" ? undefined : Number(e.target.value))} /></label>;
}
const num = (v: string) => v === "" ? NaN : Number(v);
export const novaUsina = (): ConfigUsina => ({ id: crypto.randomUUID(), nome: "", ativa: true, consumoMinimo: 0, faturaMinima: 0, aceitaPlaca: false, excedenteMinimo: 0, fatura: "", mensalidade: "Conforme consumo", serasa: "", tarifa: "com", regras: "", comissao: { tipo: "fixa", pct: 0, faixas: [{ ate: null, pct: 0, antecipacaoPct: 0 }], criterio: "reais", minimo: 0, antecipacaoPct: 0, recorrenciaPct: 0, ciclo: "semanal", versaoModelo: 2 }, atendimentos: [] });

export default function EditorUsina({ inicial, salvando, erro, onClose, onSave }: { inicial: ConfigUsina; salvando: boolean; erro: string; onClose: () => void; onSave: (u: ConfigUsina) => void }) {
  const [u, setU] = useState<ConfigUsina>(() => structuredClone(inicial));
  const [distribuidora, setDistribuidora] = useState<DistribuidoraId | "">("");
  const alterar = (v: Partial<ConfigUsina>) => setU(p => ({ ...p, ...v }));
  const atendimento = (i: number, v: Partial<AtendimentoUsina>) => alterar({ atendimentos: u.atendimentos.map((a, n) => n === i ? { ...a, ...v } : a) });
  const faixa = (i: number, j: number, v: Partial<FaixaDesconto>) => {
    const a = u.atendimentos[i]; if (!a) return;
    const faixas = a.faixas.map((f, n) => n === j ? { ...f, ...v } : f).map((f, n, fs) => ({ ...f, de: n === 0 ? f.de : fs[n - 1]?.ate ?? f.de }));
    atendimento(i, { faixas });
  };
  // Removes the key when empty: Firestore rejects undefined values.
  const fidelidade = (i: number, j: number, chave: "f12" | "f24", v: number | undefined) => {
    const a = u.atendimentos[i]; if (!a) return;
    atendimento(i, { faixas: a.faixas.map((f, n) => {
      if (n !== j) return f;
      const { [chave]: _removido, ...resto } = f;
      return v === undefined ? resto : { ...resto, [chave]: v, maximo: Math.max(Number.isFinite(v) ? v : 0, f.maximo) };
    }) });
  };
  return <Dialog.Root open onOpenChange={open => { if (!open && !salvando) onClose(); }}><Dialog.Portal>
    <Dialog.Overlay className="simulacao-overlay" />
    <Dialog.Content aria-describedby={undefined} className="simulacao-modal usina-editor" onPointerDownOutside={e => e.preventDefault()} onEscapeKeyDown={e => { if (salvando) e.preventDefault(); }}>
      <header className="simulacao-modal-head"><div><p className="simulacao-eyebrow">PROSFEC ENERGY · CATÁLOGO</p><Dialog.Title className="flex items-center gap-2 text-lg font-bold"><Zap size={20} />{inicial.nome ? `Editar ${inicial.nome}` : "Nova usina"}</Dialog.Title></div><Button type="button" variant="ghost" size="icon" aria-label="Fechar edição de usina" title="Fechar" disabled={salvando} onClick={onClose}><X /></Button></header>
      <form className="simulacao-form" onSubmit={e => { e.preventDefault(); onSave({ ...u, nome: u.nome.trim(), comissao: { ...u.comissao, versaoModelo: 2 } }); }}>
        <fieldset disabled={salvando} className="usina-fields">
          <section><h3>Dados e elegibilidade</h3><div className="usina-grid">
            <Campo rotulo="Nome da usina" valor={u.nome} max={200} onChange={nome => alterar({ nome })} />
            <label>Status<select value={u.ativa ? "ativa" : "pausada"} onChange={e => alterar({ ativa: e.target.value === "ativa" })}><option value="ativa">Ativa</option><option value="pausada">Pausada</option></select></label>
            <Campo rotulo="Consumo mínimo (kWh)" numero valor={u.consumoMinimo} onChange={v => alterar({ consumoMinimo: num(v) })} />
            <Campo rotulo="Fatura mínima (R$)" numero valor={u.faturaMinima} onChange={v => alterar({ faturaMinima: num(v) })} />
            <label>Placa solar<select value={u.aceitaPlaca ? "sim" : "nao"} onChange={e => alterar({ aceitaPlaca: e.target.value === "sim" })}><option value="nao">Não atende</option><option value="sim">Atende sob análise</option></select></label>
            {u.aceitaPlaca && <Campo rotulo="Excedente mínimo (kWh)" numero valor={u.excedenteMinimo} onChange={v => alterar({ excedenteMinimo: num(v) })} />}
          </div></section>
          <section><h3>Condições e regras operacionais</h3><div className="usina-grid">
            <Campo rotulo="Tipo de fatura" valor={u.fatura} max={200} onChange={fatura => alterar({ fatura })} />
            <Campo rotulo="Mensalidade" valor={u.mensalidade} max={200} onChange={mensalidade => alterar({ mensalidade })} />
            <Campo rotulo="Análise de crédito" valor={u.serasa} max={300} onChange={serasa => alterar({ serasa })} />
            <label>Base tarifária<select value={u.tarifa} onChange={e => alterar({ tarifa: e.target.value as "com" | "sem" })}><option value="com">COM impostos</option><option value="sem">SEM impostos</option></select></label>
            <label className="usina-full">Regras operacionais<textarea required rows={4} maxLength={10000} value={u.regras} onChange={e => alterar({ regras: e.target.value })} /></label>
          </div></section>
          <section><h3>Comissão do vendedor</h3><div className="usina-grid">
            <label>Tipo de comissão<select value={u.comissao.tipo} onChange={e => alterar({ comissao: { ...u.comissao, tipo: e.target.value as "fixa" | "escalonada", faixas: u.comissao.faixas.length ? u.comissao.faixas : [{ ate: null, pct: u.comissao.pct }] } })}><option value="fixa">Percentual fixo</option><option value="escalonada">Escalonada por faixas</option></select></label>
            <label>Ciclo de pagamento<select value={u.comissao.ciclo} onChange={e => alterar({ comissao: { ...u.comissao, ciclo: e.target.value as CicloPagamentoEnergia } })}>{Object.entries(ROTULO_CICLO).map(([id, texto]) => <option key={id} value={id}>{texto}</option>)}</select></label>
            <label>Critério das faixas<select value={u.comissao.criterio ?? "reais"} onChange={e => alterar({ comissao: { ...u.comissao, criterio: e.target.value as "kwh" | "reais" } })}><option value="reais">Base faturada (R$)</option><option value="kwh">Produção compensável (kWh)</option></select></label>
            <Campo rotulo={`Mínimo para comissão (${u.comissao.criterio === "kwh" ? "kWh" : "R$"})`} numero valor={u.comissao.minimo ?? 0} onChange={v => alterar({ comissao: { ...u.comissao, minimo: num(v) } })} />
            {u.comissao.tipo === "fixa" && <><Campo rotulo="Adesão (%)" numero valor={u.comissao.pct} onChange={v => alterar({ comissao: { ...u.comissao, pct: num(v) } })} /><Campo rotulo="Antecipação no 1º boleto pago (%)" numero valor={u.comissao.antecipacaoPct ?? 0} onChange={v => alterar({ comissao: { ...u.comissao, antecipacaoPct: num(v) } })} /></>}
            <Campo rotulo="Recorrência — boletos pagos em dia (%)" numero valor={u.comissao.recorrenciaPct ?? 0} onChange={v => alterar({ comissao: { ...u.comissao, recorrenciaPct: num(v) } })} />
          </div>
          {u.comissao.tipo === "escalonada" && <div className="usina-bands">{u.comissao.faixas.map((f, i) => <div className="usina-band" key={i}>
            <div className="grid gap-2"><span className="simulacao-muted">{i === 0 ? `De ${u.comissao.minimo ?? 0}` : `Acima de ${u.comissao.faixas[i - 1]?.ate}`} {u.comissao.criterio === "kwh" ? "kWh" : "R$"}</span>
            {f.ate === null ? <span className="simulacao-muted">Sem limite</span> : <Campo rotulo={`Até (${u.comissao.criterio === "kwh" ? "kWh" : "R$"})`} numero valor={f.ate} onChange={v => alterar({ comissao: { ...u.comissao, faixas: u.comissao.faixas.map((x, n) => n === i ? { ...x, ate: num(v) } : x) } })} />}</div>
            <Campo rotulo="Adesão da faixa (%)" numero valor={f.pct} onChange={v => alterar({ comissao: { ...u.comissao, faixas: u.comissao.faixas.map((x, n) => n === i ? { ...x, pct: num(v) } : x) } })} />
            <Campo rotulo="Antecipação no 1º boleto pago (%)" numero valor={f.antecipacaoPct ?? u.comissao.antecipacaoPct ?? 0} onChange={v => alterar({ comissao: { ...u.comissao, faixas: u.comissao.faixas.map((x, n) => n === i ? { ...x, antecipacaoPct: num(v) } : x) } })} />
            {u.comissao.faixas.length > 1 && <Button type="button" variant="ghost" size="icon" title="Remover faixa" aria-label={`Remover faixa de comissão ${i + 1}`} onClick={() => { const faixas = u.comissao.faixas.filter((_, n) => n !== i); const ultima = faixas[faixas.length - 1]; if (ultima) ultima.ate = null; alterar({ comissao: { ...u.comissao, faixas } }); }}><Trash2 /></Button>}
          </div>)}<Button type="button" variant="outline" size="sm" onClick={() => { const faixas = u.comissao.faixas.map(f => ({ ...f })); const ultima = faixas[faixas.length - 1]; if (!ultima) return; ultima.ate = (faixas[faixas.length - 2]?.ate ?? u.comissao.minimo ?? 0) + 1000; faixas.push({ ...ultima, ate: null }); alterar({ comissao: { ...u.comissao, faixas } }); }}><Plus />Adicionar faixa de comissão</Button></div>}
          <p className="usina-note">Bônus de rede: 5% sobre kWh × tarifa × (1 − desconto), somente para o indicador direto.</p>
          </section>
          <section><h3>Distribuidoras e descontos</h3><div className="usina-add-distributor">
            <label>Distribuidora<select value={distribuidora} onChange={e => setDistribuidora(e.target.value as DistribuidoraId | "")}><option value="">Selecione</option>{DISTRIBUIDORAS.filter(d => !u.atendimentos.some(a => a.distribuidora === d.id)).map(d => <option key={d.id} value={d.id}>{d.nome} ({d.uf})</option>)}</select></label>
            <Button type="button" variant="outline" disabled={!distribuidora} onClick={() => { if (!distribuidora) return; alterar({ atendimentos: [...u.atendimentos, { distribuidora, disponibilidade: null, faixas: [{ de: 0, ate: null, pct: 0, maximo: 0, detalhe: "" }] }] }); setDistribuidora(""); }}><Plus />Adicionar</Button>
          </div>
          {!u.atendimentos.length && <p className="simulacao-muted">Nenhuma distribuidora selecionada.</p>}
          {u.atendimentos.map((a, i) => <details className="usina-distributor" key={a.distribuidora} open={a.faixas.some(f => !f.detalhe)}><summary>{DISTRIBUIDORAS.find(d => d.id === a.distribuidora)?.nome}<span>{a.faixas.map(f => f.pct).join(" / ")}%</span></summary>
            <div className="usina-distributor-head"><label>Disponibilidade<select value={a.disponibilidade ?? ""} onChange={e => atendimento(i, { disponibilidade: (e.target.value || null) as Disponibilidade | null })}><option value="">Não informada</option><option>Alta</option><option>Média</option><option>Baixa</option></select></label><Button type="button" variant="ghost" size="sm" onClick={() => alterar({ atendimentos: u.atendimentos.filter((_, n) => n !== i) })}><Trash2 />Remover distribuidora</Button></div>
            {a.faixas.map((f, j) => <div className="usina-discount" key={j}>{j > 0 && <p className="simulacao-muted">Consumo a partir de {f.de} kWh</p>}<div className="usina-grid">
              {j === 0 && <Campo rotulo="Consumo a partir de (kWh)" numero valor={f.de} onChange={v => faixa(i, j, { de: num(v) })} />}
              {f.ate !== null ? <Campo rotulo="Até (kWh, exclusivo)" numero valor={f.ate} onChange={v => faixa(i, j, { ate: num(v) })} /> : <span className="simulacao-muted self-center">Sem limite de consumo</span>}
              <Campo rotulo="Sem fidelidade (%)" numero valor={f.pct} onChange={v => faixa(i, j, { pct: num(v), maximo: Math.max(num(v), f.maximo) })} />
              <CampoOpcional rotulo="12 meses de fidelidade (%)" valor={f.f12} onChange={v => fidelidade(i, j, "f12", v)} />
              <CampoOpcional rotulo="24 meses de fidelidade (%)" valor={f.f24} onChange={v => fidelidade(i, j, "f24", v)} />
              <Campo rotulo="Desconto máximo (%)" numero valor={f.maximo} onChange={v => faixa(i, j, { maximo: num(v) })} />
              <Campo rotulo="Detalhe do desconto" valor={f.detalhe} max={1000} onChange={detalhe => faixa(i, j, { detalhe })} />
            </div>{a.faixas.length > 1 && <Button type="button" variant="ghost" size="sm" onClick={() => { const fs = a.faixas.filter((_, n) => n !== j).map(f => ({ ...f })); const ultima = fs[fs.length - 1]; if (ultima) ultima.ate = null; const minimo = a.faixas[0]?.de ?? 0; atendimento(i, { faixas: fs.map((f, n) => ({ ...f, de: n === 0 ? minimo : fs[n - 1]?.ate ?? minimo })) }); }}><Trash2 />Remover faixa de desconto</Button>}</div>)}
            <Button type="button" variant="outline" size="sm" onClick={() => { const fs = a.faixas.map(f => ({ ...f })); const ultima = fs[fs.length - 1]; if (!ultima) return; ultima.ate = ultima.de + 1000; fs.push({ ...ultima, de: ultima.ate, ate: null }); atendimento(i, { faixas: fs }); }}><Plus />Adicionar faixa de consumo</Button>
          </details>)}
          </section>
        </fieldset>
        {erro && <p className="simulacao-error" role="alert">{erro}</p>}
        <footer className="simulacao-footer"><Button type="button" variant="outline" disabled={salvando} onClick={onClose}>Cancelar</Button><Button type="submit" className="simulacao-primary" disabled={salvando}>{salvando ? <Loader2 className="animate-spin" /> : <Save />}{salvando ? "Salvando…" : "Salvar usina"}</Button></footer>
      </form>
    </Dialog.Content>
  </Dialog.Portal></Dialog.Root>;
}
