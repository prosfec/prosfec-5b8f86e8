import { AlertTriangle, CheckCircle2, Clock3, FileCheck2, MessageCircle } from "lucide-react";
import { estadoPropostaSelecionadaSolar } from "../lib/chatEventosEnergia";
import type { LeadSolar, OfertaEnergia } from "../lib/validacaoFichaSolar";

function formatarDataNota(valor: unknown) {
  if (typeof valor !== "string" || !valor) return { iso: "", texto: "" };
  const data = new Date(valor);
  return Number.isNaN(data.getTime()) ? { iso: "", texto: "" } : { iso: data.toISOString(), texto: data.toLocaleString("pt-BR") };
}

export function CardPropostaSelecionadaEnergia({ lead, nota }: { lead: LeadSolar; nota: Record<string, any> }) {
  const estado = estadoPropostaSelecionadaSolar(lead);
  const escolha = lead["propostaEnergiaEscolhida"];
  const ofertaId = typeof nota["ofertaId"] === "string" ? nota["ofertaId"] : escolha?.ofertaId;
  const oferta: OfertaEnergia | undefined = ofertaId ? lead["ofertasEnergia"]?.[ofertaId] : undefined;
  const empresa = nota["empresa"] || escolha?.empresa || oferta?.empresa || "Proposta selecionada";
  const modalidadeRaw = nota["modalidade"] || escolha?.tipo || oferta?.tipo;
  const modalidade = modalidadeRaw === "alugsol" ? "Locação · AlugSol" : "Geração Distribuída";
  const desconto = typeof nota["desconto"] === "string" && nota["desconto"] ? nota["desconto"] : oferta?.desconto;
  const fidelidade = typeof nota["fidelidade"] === "string" && nota["fidelidade"] ? nota["fidelidade"] : oferta?.fidelidade;
  const economia = typeof nota["economia"] === "string" && nota["economia"] ? nota["economia"] : oferta?.economia;
  const locacao = typeof nota["locacao"] === "string" && nota["locacao"] ? nota["locacao"] : oferta?.locacao;
  const { iso, texto: enviadaEm } = formatarDataNota(nota["data"] || escolha?.selecionadaEm);

  return <article className="cotacao-evento escolha-evento" aria-label="Proposta selecionada pelo parceiro">
    <header className="cotacao-evento-head escolha-evento-head">
      <span className="cotacao-evento-icon"><CheckCircle2 aria-hidden="true" /></span>
      <div className="min-w-0">
        <span className="cotacao-evento-marca">PROSFEC ENERGY · CONFIRMAÇÃO OFICIAL</span>
        <h3>Proposta selecionada</h3>
      </div>
    </header>
    <div className="cotacao-evento-body">
      <p className="cotacao-evento-meta">Confirmada por <strong>{nota["autor"] || "Parceiro"}</strong>{enviadaEm && <> · <time dateTime={iso}>{enviadaEm}</time></>}</p>
      <dl className="cotacao-evento-dados">
        <div><dt>Usina / proposta escolhida</dt><dd>{empresa}</dd></div>
        <div><dt>Modalidade</dt><dd>{modalidade}</dd></div>
        {desconto && <div><dt>{modalidadeRaw === "alugsol" ? "Economia / Projeção" : "Desconto estimado"}</dt><dd>{desconto}{modalidadeRaw !== "alugsol" && !desconto.includes("%") ? "%" : ""}</dd></div>}
        {modalidadeRaw !== "alugsol" && fidelidade && <div><dt>Fidelidade</dt><dd>{fidelidade}</dd></div>}
        {economia && <div><dt>Economia mensal estimada</dt><dd>{economia.includes("R$") ? economia : `R$ ${economia}`}</dd></div>}
        {locacao && <div><dt>Locação mensal</dt><dd>{locacao.includes("R$") ? locacao : `R$ ${locacao}`}</dd></div>}
      </dl>
      <p className="cotacao-evento-meta">Ficha preenchida e documentos obrigatórios anexados.</p>
      <div className={`cotacao-evento-status ${estado.codigo === "pendente" ? "cotacao-evento-status-pendente" : estado.codigo === "encerrado" ? "" : "cotacao-evento-status-respondida"}`} role="status">
        {estado.codigo === "pendente" ? <Clock3 aria-hidden="true" /> : estado.codigo === "enviado" ? <FileCheck2 aria-hidden="true" /> : <CheckCircle2 aria-hidden="true" />}
        <span>{estado.texto}</span>
      </div>
    </div>
  </article>;
}

export function CardPendenciaMesaEnergia({ nota }: { nota: Record<string, any> }) {
  const titulo = typeof nota["titulo"] === "string" && nota["titulo"].trim() ? nota["titulo"].trim() : "Pendência operacional";
  const texto = typeof nota["texto"] === "string" ? nota["texto"] : "";
  const { iso, texto: enviadaEm } = formatarDataNota(nota["data"]);

  return <article className="cotacao-evento pendencia-evento" aria-label={`Pendência: ${titulo}`}>
    <header className="cotacao-evento-head pendencia-evento-head">
      <span className="cotacao-evento-icon"><AlertTriangle aria-hidden="true" /></span>
      <div className="min-w-0">
        <span className="cotacao-evento-marca">MESA DE OPERAÇÕES · PENDÊNCIA</span>
        <h3>{titulo}</h3>
      </div>
    </header>
    <div className="cotacao-evento-body">
      <p className="pendencia-evento-texto">{texto}</p>
      <p className="cotacao-evento-meta">Enviada por <strong>{nota["autor"] || "Mesa PROSFEC"}</strong>{enviadaEm && <> · <time dateTime={iso}>{enviadaEm}</time></>}</p>
    </div>
  </article>;
}

export function CardFollowupMesaEnergia({ nota }: { nota: Record<string, any> }) {
  const titulo = typeof nota["titulo"] === "string" && nota["titulo"].trim() ? nota["titulo"].trim() : "Follow-up da Mesa";
  const texto = typeof nota["texto"] === "string" ? nota["texto"] : "";
  const { iso, texto: enviadaEm } = formatarDataNota(nota["data"]);
  return <article className="cotacao-evento followup-evento" aria-label={`Follow-up: ${titulo}`}>
    <header className="cotacao-evento-head followup-evento-head">
      <span className="cotacao-evento-icon"><MessageCircle aria-hidden="true" /></span>
      <div className="min-w-0">
        <span className="cotacao-evento-marca">MESA DE OPERAÇÕES · FOLLOW-UP</span>
        <h3>{titulo}</h3>
      </div>
    </header>
    <div className="cotacao-evento-body">
      <p className="pendencia-evento-texto">{texto}</p>
      <p className="cotacao-evento-meta">Enviado por <strong>{nota["autor"] || "Mesa PROSFEC"}</strong>{enviadaEm && <> · <time dateTime={iso}>{enviadaEm}</time></>}</p>
    </div>
  </article>;
}
