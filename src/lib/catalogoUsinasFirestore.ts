import { doc, getDoc, runTransaction, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../firebase";
import { atualizarCondicoesOficiais, atualizarUsina, atualizarModeloComissao121, catalogoInicial, validarCatalogo, type CatalogoUsinas, type ConfigUsina } from "./configuracaoUsinas";

const referencia = () => doc(db, "configuracoes", "catalogo_usinas");
function lerDados(dados: unknown): CatalogoUsinas {
  const c = dados as CatalogoUsinas;
  validarCatalogo(c);
  return atualizarCondicoesOficiais(atualizarModeloComissao121({ versao: 1, revisao: c.revisao, usinas: c.usinas }));
}
export async function carregarCatalogoUsinas(): Promise<CatalogoUsinas> {
  const snap = await getDoc(referencia());
  return snap.exists() ? lerDados(snap.data()) : catalogoInicial();
}
export async function salvarUsina(usina: ConfigUsina, revisao: number): Promise<CatalogoUsinas> {
  const usuario = auth.currentUser;
  if (!usuario) throw new Error("Entre novamente para salvar a usina.");
  return runTransaction(db, async transaction => {
    const ref = referencia();
    const snap = await transaction.get(ref);
    const atual = snap.exists() ? lerDados(snap.data()) : catalogoInicial();
    if (atual.revisao !== revisao) throw new Error("Outro administrador atualizou o catálogo. Atualize a lista e revise antes de salvar.");
    const proximo = atualizarUsina(atual, usina);
    // Existing configuracoes rules enforce admin-only writes, including this document.
    transaction.set(ref, { ...proximo, atualizadoEm: serverTimestamp(), atualizadoPor: usuario.uid });
    return proximo;
  });
}