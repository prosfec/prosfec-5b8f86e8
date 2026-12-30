import { useState } from "react";
import { Copy, Link2, Loader2, RefreshCw, X } from "lucide-react";
import { toast } from "sonner";
import { impedimentoLinkCliente, linkClienteAtivo, urlChatCliente } from "../lib/chatClienteEnergia";
import { encerrarLinkClienteEnergia, gerarLinkClienteEnergia } from "../lib/linkClienteEnergia";
import type { LeadSolar } from "../lib/validacaoFichaSolar";

/** Controle do link do cliente no topo do Chat Operacional (parceiro e Mesa usam o mesmo link ativo). */
export function LinkClienteChatEnergia({ lead, onUpdated }: { lead: LeadSolar; onUpdated: (updates: Record<string, unknown>) => void }) {
  const [aberto, setAberto] = useState(false);
  const [ocupado, setOcupado] = useState("");
  const leadId = String(lead["id"]);
  const codigo = linkClienteAtivo(lead);
  const impedimento = impedimentoLinkCliente(lead);
  const url = codigo ? urlChatCliente(window.location.origin, codigo, leadId) : "";

  async function copiar(texto: string) {
    try { await navigator.clipboard.writeText(texto); toast.success("Link do cliente copiado."); }
    catch { toast.info("Copie o link exibido na caixa."); }
  }
  async function executar(acao: "gerar" | "novo" | "encerrar") {
    if (ocupado) return;
    if (acao === "novo" && !window.confirm("Gerar um novo link? O link atual deixa de funcionar imediatamente.")) return;
    if (acao === "encerrar" && !window.confirm("Encerrar o link do cliente? Ele deixa de abrir o chat imediatamente.")) return;
    setOcupado(acao);
    try {
      const updates = acao === "encerrar" ? await encerrarLinkClienteEnergia(leadId) : await gerarLinkClienteEnergia(leadId, acao === "novo");
      onUpdated(updates);
      if (acao === "encerrar") toast.success("Link do cliente encerrado.");
      else {
        const novo = linkClienteAtivo({ ...lead, ...updates });
        if (novo) await copiar(urlChatCliente(window.location.origin, novo, leadId));
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível atualizar o link do cliente.");
    } finally { setOcupado(""); }
  }

  return <div className="link-cliente">
    <button type="button" className="link-cliente-botao" aria-expanded={aberto} onClick={() => setAberto(v => !v)}>
      <Link2 aria-hidden="true" /> Link do cliente{codigo && <span className="link-cliente-ativo">ativo</span>}
    </button>
    {aberto && <div className="link-cliente-painel">
      {impedimento ? <p className="link-cliente-aviso">{impedimento}</p> : codigo ? <>
        <p className="link-cliente-texto">O cliente abre este link, confirma o e-mail cadastrado e acompanha o chat, a ficha, os documentos e as propostas. Notas internas não aparecem para ele.</p>
        <input readOnly aria-label="Link do cliente" value={url} onFocus={e => e.currentTarget.select()} />
        <div className="link-cliente-acoes">
          <button type="button" onClick={() => copiar(url)}><Copy aria-hidden="true" /> Copiar link</button>
          <button type="button" disabled={!!ocupado} onClick={() => executar("novo")}>{ocupado === "novo" ? <Loader2 className="animate-spin" aria-hidden="true" /> : <RefreshCw aria-hidden="true" />} Gerar novo</button>
          <button type="button" className="link-cliente-perigo" disabled={!!ocupado} onClick={() => executar("encerrar")}>{ocupado === "encerrar" ? <Loader2 className="animate-spin" aria-hidden="true" /> : <X aria-hidden="true" />} Encerrar link</button>
        </div>
      </> : <>
        <p className="link-cliente-texto">Gere um link exclusivo para o cliente acompanhar este atendimento pelo navegador, sem criar conta. O acesso é liberado pelo e-mail cadastrado.</p>
        <div className="link-cliente-acoes">
          <button type="button" disabled={!!ocupado} onClick={() => executar("gerar")}>{ocupado === "gerar" ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Link2 aria-hidden="true" />} Gerar e copiar link</button>
        </div>
      </>}
    </div>}
  </div>;
}
