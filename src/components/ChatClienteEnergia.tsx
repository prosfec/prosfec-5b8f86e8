import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { AlertTriangle, CheckCircle2, Clock3, Download, FileCheck2, FileText, Loader2, Lock, MessageCircle, Send, ShieldCheck, UploadCloud, Zap } from "lucide-react";
import { DISTRIBUIDORAS } from "../lib/catalogoUsinas";
import { ESTADOS_CIVIS_CLIENTE, LIMITE_TEXTO_CLIENTE, type ChaveCampoCliente, type ChaveDocumentoCliente, type MensagemCliente, type OfertaCliente, type VisaoCliente } from "../lib/chatClienteEnergia";

const TIPOS_ARQUIVO = ["application/pdf", "image/jpeg", "image/png", "image/webp"];
const ARQUIVO_MAX = 15 * 1024 * 1024;

class ErroChat extends Error { constructor(public status: number, mensagem: string) { super(mensagem); } }

async function chamar(corpo: Record<string, unknown>): Promise<{ sessao?: string; visao: VisaoCliente }> {
  let resposta: Response;
  try {
    resposta = await fetch("/api/public/chat-cliente", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpo) });
  } catch {
    throw new ErroChat(0, "Sem conexão. Verifique sua internet e tente novamente.");
  }
  const dados = await resposta.json().catch(() => null);
  if (!resposta.ok || !dados?.visao) throw new ErroChat(resposta.status, typeof dados?.error === "string" ? dados.error : "Não foi possível concluir agora. Tente novamente.");
  return dados;
}

function lerArquivo(arquivo: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onload = () => resolve(String(leitor.result).split(",")[1] || "");
    leitor.onerror = () => reject(new Error("Não foi possível ler o arquivo."));
    leitor.readAsDataURL(arquivo);
  });
}

function dataHora(iso: string) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}
const reais = (v: string) => (v.includes("R$") ? v : `R$ ${v}`);

export default function ChatClienteEnergia({ token }: { token: string }) {
  const chave = `prosfec-chat-cliente:${token}`;
  const [sessao, setSessao] = useState("");
  const [visao, setVisao] = useState<VisaoCliente | null>(null);
  const [fase, setFase] = useState<"carregando" | "acesso" | "chat">("carregando");
  const [email, setEmail] = useState("");
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState("");
  const [texto, setTexto] = useState("");
  const [campos, setCampos] = useState<Partial<Record<ChaveCampoCliente, string>>>({});
  const fim = useRef<HTMLDivElement | null>(null);
  const arquivoRef = useRef<HTMLInputElement | null>(null);
  const docAlvo = useRef<ChaveDocumentoCliente | null>(null);
  const totalMensagens = visao?.mensagens.length ?? 0;

  const sair = useCallback((mensagem: string) => {
    window.localStorage.removeItem(chave);
    setSessao(""); setVisao(null); setFase("acesso"); setErro(mensagem);
  }, [chave]);

  // Retoma o acesso já confirmado neste aparelho.
  useEffect(() => {
    const salva = window.localStorage.getItem(chave) || "";
    if (!salva) { setFase("acesso"); return; }
    let ativo = true;
    chamar({ acao: "carregar", token, sessao: salva })
      .then(r => { if (ativo) { setSessao(salva); setVisao(r.visao); setFase("chat"); } })
      .catch(() => { if (ativo) { window.localStorage.removeItem(chave); setFase("acesso"); } });
    return () => { ativo = false; };
  }, [chave, token]);

  // Atualiza a conversa enquanto a tela está aberta.
  useEffect(() => {
    if (fase !== "chat" || !sessao) return;
    const id = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      chamar({ acao: "carregar", token, sessao }).then(r => setVisao(r.visao)).catch(e => {
        if (e instanceof ErroChat && (e.status === 401 || e.status === 403)) sair(e.status === 401 ? e.message : "Este link não está mais ativo. Fale com seu consultor.");
      });
    }, 20000);
    return () => window.clearInterval(id);
  }, [fase, sessao, token, sair]);

  useEffect(() => { fim.current?.scrollIntoView({ block: "end" }); }, [totalMensagens, fase]);

  async function agir(nome: string, corpo: Record<string, unknown>): Promise<boolean> {
    if (ocupado) return false;
    setOcupado(nome); setErro("");
    try {
      const r = await chamar({ ...corpo, token, sessao });
      setVisao(r.visao);
      return true;
    } catch (e) {
      if (e instanceof ErroChat && (e.status === 401 || e.status === 403)) sair(e.message);
      else setErro(e instanceof Error ? e.message : "Não foi possível concluir agora.");
      return false;
    } finally { setOcupado(""); }
  }

  async function entrar(evento: FormEvent) {
    evento.preventDefault();
    if (ocupado) return;
    setOcupado("entrar"); setErro("");
    try {
      const r = await chamar({ acao: "entrar", token, email });
      if (!r.sessao) throw new ErroChat(503, "Não foi possível concluir agora. Tente novamente.");
      window.localStorage.setItem(chave, r.sessao);
      setSessao(r.sessao); setVisao(r.visao); setFase("chat");
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível confirmar o acesso.");
    } finally { setOcupado(""); }
  }

  async function enviarMensagem(evento?: FormEvent) {
    evento?.preventDefault();
    const limpo = texto.trim();
    if (!limpo) return;
    if (await agir("mensagem", { acao: "mensagem", texto: limpo })) setTexto("");
  }

  async function salvarFicha(evento: FormEvent) {
    evento.preventDefault();
    if (await agir("ficha", { acao: "ficha", campos })) setCampos({});
  }

  function pedirArquivo(chaveDoc: ChaveDocumentoCliente) {
    docAlvo.current = chaveDoc;
    arquivoRef.current?.click();
  }
  async function enviarArquivo(arquivo: File | undefined) {
    const chaveDoc = docAlvo.current;
    if (!arquivo || !chaveDoc) return;
    if (!TIPOS_ARQUIVO.includes(arquivo.type)) { setErro("Envie o documento em PDF ou foto (JPG, PNG ou WEBP)."); return; }
    if (arquivo.size > ARQUIVO_MAX) { setErro("O arquivo excede 15 MB."); return; }
    let base64 = "";
    try { base64 = await lerArquivo(arquivo); } catch { setErro("Não foi possível ler o arquivo."); return; }
    await agir(`doc:${chaveDoc}`, { acao: "documento", chave: chaveDoc, arquivo: { base64, tipo: arquivo.type, nome: arquivo.name } });
  }

  async function escolher(oferta: OfertaCliente) {
    if (!window.confirm(`Confirmar a proposta de ${oferta.empresa}? Sua escolha será enviada para a Mesa dar continuidade ao contrato.`)) return;
    await agir(`escolher:${oferta.id}`, { acao: "escolher", ofertaId: oferta.id });
  }

  const cabecalho = <header className="chat-cliente-topo">
    <span className="chat-cliente-marca"><Zap aria-hidden="true" /> PROSFEC ENERGY</span>
    {visao && <span className="chat-cliente-etapa">{visao.etapa}</span>}
  </header>;

  if (fase === "carregando") return <div className="dark chat-cliente">{cabecalho}<main className="chat-cliente-centro"><Loader2 className="animate-spin" aria-label="Carregando" /></main></div>;

  if (fase === "acesso" || !visao) return <div className="dark chat-cliente">
    {cabecalho}
    <main className="chat-cliente-centro">
      <form className="chat-cliente-acesso" onSubmit={entrar}>
        <span className="chat-cliente-acesso-icone"><ShieldCheck aria-hidden="true" /></span>
        <h1>Acompanhe seu atendimento</h1>
        <p>Para sua segurança, confirme o e-mail informado no seu cadastro. Não é preciso criar conta nem senha.</p>
        <label htmlFor="chat-cliente-email">E-mail cadastrado</label>
        <input id="chat-cliente-email" type="email" inputMode="email" autoComplete="email" required maxLength={254} value={email} onChange={e => setEmail(e.target.value)} placeholder="voce@email.com" />
        {erro && <p role="alert" className="chat-cliente-erro">{erro}</p>}
        <button type="submit" className="chat-cliente-primario" disabled={ocupado === "entrar"}>{ocupado === "entrar" ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Lock aria-hidden="true" />} Acessar meu atendimento</button>
      </form>
    </main>
  </div>;

  const camposPendentes = visao.ficha.campos.filter(c => !c.preenchido);
  const docsPendentes = visao.documentos.filter(d => d.status !== "recebido");
  const podeEscolher = !visao.escolhida && visao.pendenciasEscolha.length === 0;

  const botaoDocumento = (chaveDoc: ChaveDocumentoCliente, rotulo: string, substituir: boolean) => (
    <button type="button" className="chat-cliente-upload" disabled={!!ocupado} onClick={() => pedirArquivo(chaveDoc)}>
      {ocupado === `doc:${chaveDoc}` ? <Loader2 className="animate-spin" aria-hidden="true" /> : <UploadCloud aria-hidden="true" />} {substituir ? "Substituir" : "Enviar"} {rotulo}
    </button>
  );

  function renderMensagem(m: MensagemCliente) {
    if (m.tipo === "simulacao") return <section key={m.id} className="simulacoes-chat" aria-label="Propostas da Mesa">
      <div className="simulacao-pacote-head"><Zap size={16} aria-hidden="true" /><span>Propostas preparadas pela Mesa</span></div>
      {(m.ofertaIds || []).map(id => {
        const o = visao?.ofertas[id];
        if (!o) return null;
        const selecionada = visao?.escolhida === id;
        return <article key={id} className={`simulacao-card ${selecionada ? "simulacao-selecionada" : ""}`}>
          <div className="simulacao-card-top"><span className="simulacao-eyebrow">{o.tipo === "alugsol" ? "LOCAÇÃO · ALUGSOL" : "GERAÇÃO DISTRIBUÍDA"}</span>{selecionada && <span className="simulacao-selo"><CheckCircle2 size={14} aria-hidden="true" /> Selecionada</span>}</div>
          <h3>{o.empresa}</h3>
          <div className="simulacao-indicadores">
            {o.desconto && <div><span>{o.tipo === "gd" ? "Desconto estimado" : "Economia / Projeção"}</span><strong>{o.desconto}{o.tipo === "gd" && !o.desconto.includes("%") ? "%" : ""}</strong></div>}
            {o.tipo === "gd" && o.fidelidade && <div><span>Fidelidade</span><strong>{o.fidelidade}</strong></div>}
            {o.economia && <div><span>Economia mensal estimada</span><strong>{reais(o.economia)}</strong></div>}
            {o.locacao && <div><span>Locação mensal</span><strong>{reais(o.locacao)}</strong></div>}
          </div>
          <div className="simulacao-actions"><a className="chat-cliente-link" href={o.pdfUrl} target="_blank" rel="noopener noreferrer"><Download aria-hidden="true" /> Ver proposta em PDF</a></div>
          <details className="simulacao-regras"><summary><FileText size={14} aria-hidden="true" /> Regras e condições</summary><p>{o.regras}{o.observacao ? `\n\n${o.observacao}` : ""}</p></details>
          {!visao?.escolhida && <>
            {!podeEscolher && <details className="simulacao-pendencias"><summary><Lock size={14} aria-hidden="true" /> Para selecionar, complete: {visao?.pendenciasEscolha.length} item(ns)</summary><ul>{visao?.pendenciasEscolha.map(p => <li key={p}>{p}</li>)}</ul></details>}
            <button type="button" className="chat-cliente-primario" disabled={!podeEscolher || !!ocupado} onClick={() => escolher(o)}>
              {ocupado === `escolher:${id}` ? <Loader2 className="animate-spin" aria-hidden="true" /> : podeEscolher ? <CheckCircle2 aria-hidden="true" /> : <Lock aria-hidden="true" />} Selecionar esta proposta
            </button>
          </>}
          {visao?.escolhida && !selecionada && <p className="simulacao-muted">Outra proposta foi selecionada.</p>}
        </article>;
      })}
    </section>;

    if (m.tipo === "pendencia" || m.tipo === "followup") {
      const pend = m.tipo === "pendencia";
      return <article key={m.id} className={`cotacao-evento ${pend ? "pendencia-evento" : "followup-evento"}`}>
        <header className={`cotacao-evento-head ${pend ? "pendencia-evento-head" : "followup-evento-head"}`}>
          <span className="cotacao-evento-icon">{pend ? <AlertTriangle aria-hidden="true" /> : <MessageCircle aria-hidden="true" />}</span>
          <div className="min-w-0"><span className="cotacao-evento-marca">MESA DE OPERAÇÕES · {pend ? "PENDÊNCIA" : "ACOMPANHAMENTO"}</span><h3>{m.titulo || (pend ? "Pendência" : "Acompanhamento")}</h3></div>
        </header>
        <div className="cotacao-evento-body">
          <p className="pendencia-evento-texto">{m.texto}</p>
          {m.documentos?.map(d => d.aberto
            ? <div key={d.chave}>{botaoDocumento(d.chave, d.rotulo, visao?.documentos.find(x => x.chave === d.chave)?.status === "reenvio")}</div>
            : <p key={d.chave} className="cotacao-evento-status cotacao-evento-status-respondida"><FileCheck2 aria-hidden="true" /><span>{d.rotulo}: arquivo recebido</span></p>)}
          <p className="cotacao-evento-meta">{m.autor}{dataHora(m.data) && ` · ${dataHora(m.data)}`}</p>
        </div>
      </article>;
    }

    if (m.tipo === "escolha" || m.tipo === "solicitacao") {
      const escolha = m.tipo === "escolha";
      return <article key={m.id} className={`cotacao-evento ${escolha ? "escolha-evento" : ""}`}>
        <header className={`cotacao-evento-head ${escolha ? "escolha-evento-head" : ""}`}>
          <span className="cotacao-evento-icon">{escolha ? <CheckCircle2 aria-hidden="true" /> : <Clock3 aria-hidden="true" />}</span>
          <div className="min-w-0"><span className="cotacao-evento-marca">PROSFEC ENERGY</span><h3>{escolha ? "Proposta selecionada" : "Cotação solicitada à Mesa"}</h3></div>
        </header>
        <div className="cotacao-evento-body">
          {escolha && m.titulo && <p className="pendencia-evento-texto">{m.titulo}</p>}
          <p className="cotacao-evento-meta">{escolha ? "Escolha registrada. A Mesa dará continuidade ao contrato." : "A Mesa está preparando as propostas para o seu perfil."}{dataHora(m.data) && ` · ${dataHora(m.data)}`}</p>
        </div>
      </article>;
    }

    return <div key={m.id} className={`chat-cliente-linha ${m.lado === "cliente" ? "chat-cliente-linha-eu" : ""}`}>
      <div className={`chat-cliente-bolha chat-cliente-bolha-${m.lado}`}>
        <p className="chat-cliente-autor">{m.lado === "cliente" ? "Você" : m.lado === "parceiro" ? `Consultor · ${m.autor}` : m.autor}</p>
        <p className="chat-cliente-texto">{m.texto}</p>
        {m.anexo && <a className="chat-cliente-link" href={m.anexo.url} target="_blank" rel="noopener noreferrer"><FileText aria-hidden="true" /> {m.anexo.nome}</a>}
        {m.linkAssinatura && <a className="chat-cliente-link" href={m.linkAssinatura} target="_blank" rel="noopener noreferrer"><FileCheck2 aria-hidden="true" /> Abrir contrato para assinatura</a>}
        <p className="chat-cliente-hora">{dataHora(m.data)}</p>
      </div>
    </div>;
  }

  return <div className="dark chat-cliente">
    {cabecalho}
    <input ref={arquivoRef} type="file" hidden accept="application/pdf,image/jpeg,image/png,image/webp" onChange={e => { const f = e.target.files?.[0]; e.target.value = ""; void enviarArquivo(f); }} />
    <main className="chat-cliente-corpo">
      <section className="chat-cliente-resumo">
        <p className="chat-cliente-ola">Olá, {visao.cliente.split(" ")[0]}</p>
        <h1>{visao.titulo}</h1>
        <p>Acompanhe aqui cada etapa do seu atendimento, envie o que estiver pendente e fale com a nossa equipe.</p>
      </section>

      <details className="chat-cliente-painel" open={camposPendentes.length > 0}>
        <summary><span>Sua ficha</span><span className={camposPendentes.length ? "chat-cliente-selo-pendente" : "chat-cliente-selo-ok"}>{camposPendentes.length ? `${camposPendentes.length} pendente(s)` : "Completa"}</span></summary>
        <ul className="chat-cliente-lista">
          {visao.ficha.campos.filter(c => c.preenchido).map(c => <li key={c.chave}><span>{c.rotulo}</span><span className="chat-cliente-selo-ok">Já informado</span></li>)}
        </ul>
        {camposPendentes.length > 0 && <form className="chat-cliente-ficha" onSubmit={salvarFicha}>
          {camposPendentes.map(c => <label key={c.chave}>
            <span>{c.rotulo}</span>
            {c.chave === "estadoCivil" || c.chave === "distribuidora"
              ? <select value={campos[c.chave] || ""} onChange={e => setCampos(p => ({ ...p, [c.chave]: e.target.value }))}>
                  <option value="">Selecione</option>
                  {c.chave === "estadoCivil" ? ESTADOS_CIVIS_CLIENTE.map(o => <option key={o} value={o}>{o}</option>) : DISTRIBUIDORAS.map(d => <option key={d.id} value={d.nome}>{d.nome} ({d.uf})</option>)}
                </select>
              : <input type={c.chave === "email" ? "email" : "text"} inputMode={c.chave === "cpf" || c.chave === "cnpj" || c.chave === "telefone" ? "numeric" : undefined} maxLength={160} value={campos[c.chave] || ""} onChange={e => setCampos(p => ({ ...p, [c.chave]: e.target.value }))} />}
          </label>)}
          <button type="submit" className="chat-cliente-primario" disabled={!!ocupado || !Object.values(campos).some(v => v && v.trim())}>{ocupado === "ficha" ? <Loader2 className="animate-spin" aria-hidden="true" /> : <CheckCircle2 aria-hidden="true" />} Salvar meus dados</button>
        </form>}
      </details>

      <details className="chat-cliente-painel" open={docsPendentes.length > 0}>
        <summary><span>Documentos</span><span className={docsPendentes.length ? "chat-cliente-selo-pendente" : "chat-cliente-selo-ok"}>{docsPendentes.length ? `${docsPendentes.length} pendente(s)` : "Recebidos"}</span></summary>
        <ul className="chat-cliente-lista">
          {visao.documentos.map(d => <li key={d.chave}>
            <span>{d.rotulo}</span>
            {d.status === "recebido" ? <span className="chat-cliente-selo-ok">Recebido</span> : botaoDocumento(d.chave, "", d.status === "reenvio")}
          </li>)}
        </ul>
        <p className="chat-cliente-nota"><ShieldCheck aria-hidden="true" /> Por segurança, os arquivos enviados não ficam visíveis nem podem ser baixados por este link.</p>
      </details>

      <section className="chat-cliente-conversa" aria-label="Conversa do atendimento">
        {visao.mensagens.length ? visao.mensagens.map(renderMensagem) : <p className="chat-cliente-vazio">Nenhuma mensagem ainda. Escreva abaixo para falar com a equipe.</p>}
        <div ref={fim} />
      </section>
    </main>

    <form className="chat-cliente-compor" onSubmit={enviarMensagem}>
      {erro && <p role="alert" className="chat-cliente-erro">{erro}</p>}
      <div>
        <textarea rows={1} aria-label="Escreva sua mensagem" maxLength={LIMITE_TEXTO_CLIENTE} value={texto} placeholder="Escreva sua mensagem..." onChange={e => setTexto(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void enviarMensagem(); } }} />
        <button type="submit" aria-label="Enviar mensagem" disabled={!texto.trim() || !!ocupado}>{ocupado === "mensagem" ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Send aria-hidden="true" />}</button>
      </div>
    </form>
  </div>;
}
