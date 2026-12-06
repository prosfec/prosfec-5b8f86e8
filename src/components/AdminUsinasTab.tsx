import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Search, RefreshCw, Zap, Loader2 } from "lucide-react";
import { Button } from "./ui/button";
import EditorUsina, { novaUsina } from "./EditorUsina";
import { useCatalogoUsinas, CATALOGO_USINAS_KEY } from "../hooks/useCatalogoUsinas";
import { salvarUsina } from "../lib/catalogoUsinasFirestore";
import { ROTULO_CICLO } from "../lib/comissoesEnergia";
import type { CatalogoUsinas, ConfigUsina } from "../lib/configuracaoUsinas";
import { toast } from "sonner";

export function ListaUsinas({ catalogo, atualizando, onAtualizar, onSalvar }: { catalogo: CatalogoUsinas; atualizando: boolean; onAtualizar: () => void; onSalvar: (u: ConfigUsina) => Promise<void> }) {
  const [busca, setBusca] = useState("");
  const [editando, setEditando] = useState<ConfigUsina | null>(null);
  const [erro, setErro] = useState("");
  const [salvando, setSalvando] = useState(false);
  const usinas = catalogo.usinas.filter(u => u.nome.toLocaleLowerCase("pt-BR").includes(busca.toLocaleLowerCase("pt-BR")));
  const editar = (u: ConfigUsina) => { setErro(""); setEditando(u); };
  return <section className="usinas-admin" aria-label="Catálogo de usinas">
    <header className="usinas-admin-head"><div><p className="simulacao-eyebrow">PROSFEC ENERGY</p><h2><Zap size={22} />Usinas</h2><p className="simulacao-muted">{catalogo.usinas.filter(u => u.ativa).length} ativas · {catalogo.usinas.filter(u => !u.ativa).length} pausadas</p></div><div className="flex gap-2"><Button type="button" variant="outline" size="icon" disabled={atualizando} onClick={onAtualizar} aria-label="Atualizar catálogo" title="Atualizar catálogo"><RefreshCw className={atualizando ? "animate-spin" : ""} /></Button><Button type="button" className="simulacao-primary" onClick={() => editar(novaUsina())}><Plus />Nova usina</Button></div></header>
    <label className="usinas-search"><Search size={16} /><input aria-label="Buscar usina" placeholder="Buscar usina" value={busca} onChange={e => setBusca(e.target.value)} /></label>
    <div className="usinas-table-wrap"><table className="usinas-table"><thead><tr><th>Usina</th><th>Status</th><th>Comissão</th><th>Ciclo de pagamento</th><th>Distribuidoras</th><th><span className="sr-only">Ações</span></th></tr></thead><tbody>{usinas.map(u => <tr key={u.id}><td className="font-bold">{u.nome}</td><td><span className={u.ativa ? "usina-status" : "usina-status usina-paused"}>{u.ativa ? "Ativa" : "Pausada"}</span></td><td>{u.comissao.tipo === "fixa" ? `${u.comissao.pct}%` : `${Math.min(...u.comissao.faixas.map(f => f.pct))}%–${Math.max(...u.comissao.faixas.map(f => f.pct))}%`}<small>{u.comissao.tipo === "fixa" ? "Fixa" : "Escalonada"}</small></td><td>{ROTULO_CICLO[u.comissao.ciclo]}</td><td>{u.atendimentos.length}</td><td><Button type="button" variant="outline" size="sm" onClick={() => editar(u)} aria-label={`Editar ${u.nome}`}><Pencil />Editar</Button></td></tr>)}</tbody></table></div>
    {!usinas.length && <p className="py-8 text-center simulacao-muted">Nenhuma usina encontrada.</p>}
    {editando && <EditorUsina inicial={editando} salvando={salvando} erro={erro} onClose={() => setEditando(null)} onSave={async u => { setSalvando(true); setErro(""); try { await onSalvar(u); setEditando(null); } catch (e) { setErro(e instanceof Error ? e.message : "Não foi possível salvar a usina."); } finally { setSalvando(false); } }} />}
  </section>;
}
export default function AdminUsinasTab({ userRole }: { userRole: string }) {
  const catalogo = useCatalogoUsinas(userRole === "admin");
  const queryClient = useQueryClient();
  if (userRole !== "admin") return null;
  if (catalogo.isPending) return <p className="usinas-admin simulacao-muted flex items-center gap-2" role="status"><Loader2 className="animate-spin" />Carregando usinas…</p>;
  if (!catalogo.data || catalogo.isError) return <div className="usinas-admin"><p role="alert" className="simulacao-error">Não foi possível carregar o catálogo de usinas.</p><Button variant="outline" onClick={() => catalogo.refetch()}>Tentar novamente</Button></div>;
  return <ListaUsinas catalogo={catalogo.data} atualizando={catalogo.isFetching} onAtualizar={() => catalogo.refetch()} onSalvar={async u => { const atualizado = await salvarUsina(u, catalogo.data.revisao); queryClient.setQueryData(CATALOGO_USINAS_KEY, atualizado); toast.success("Usina salva com sucesso."); }} />;
}
