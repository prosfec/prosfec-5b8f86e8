import { BadgeDollarSign, Banknote, FileText, MessageSquareText, ReceiptText, ScrollText, ShieldCheck, SolarPanel, Zap } from "lucide-react";
import type { CondicoesUsina } from "../lib/catalogoUsinas";

const BLOCOS: { chave: keyof CondicoesUsina; rotulo: string; icone: typeof FileText }[] = [
  { chave: "fatura", rotulo: "Fatura", icone: FileText },
  { chave: "serasa", rotulo: "Serasa", icone: ShieldCheck },
  { chave: "mensalidade", rotulo: "Mensalidade", icone: Banknote },
  { chave: "placaSolar", rotulo: "Placa Solar", icone: SolarPanel },
  { chave: "valorMinimo", rotulo: "Valor Mínimo", icone: BadgeDollarSign },
  { chave: "regraTarifaria", rotulo: "Regra Tarifária", icone: ReceiptText },
];

/** Grade Fintech Premium com os 6 blocos, o card fixo das regras do cadastro da usina e a observação da Mesa. */
export function GradeCondicoesUsina({ condicoes, empresa, observacao, regras }: { condicoes: CondicoesUsina; empresa?: string; observacao?: string; regras?: string }) {
  return <section className="condicoes-usina" aria-label="Condições e regras operacionais">
    <header className="condicoes-usina-head"><span><Zap size={14} /> Condições & regras operacionais</span>{empresa && <em>{empresa}</em>}</header>
    <dl className="condicoes-usina-grid">
      {BLOCOS.map(({ chave, rotulo, icone: Icone }) => <div key={chave} className="condicoes-usina-item">
        <span className="condicoes-usina-icone" aria-hidden="true"><Icone size={16} /></span>
        <div className="min-w-0"><dt>{rotulo}</dt><dd>{typeof condicoes[chave] === "string" && condicoes[chave] ? condicoes[chave] : "N/A"}</dd></div>
      </div>)}
    </dl>
    {regras && <div className="condicoes-usina-regras"><ScrollText size={16} aria-hidden="true" /><div className="min-w-0"><strong>Regras operacionais</strong><p>{regras}</p></div></div>}
    {observacao && <div className="condicoes-usina-obs"><MessageSquareText size={14} aria-hidden="true" /><div className="min-w-0"><strong>Observação da Mesa</strong><p>{observacao}</p></div></div>}
  </section>;
}
