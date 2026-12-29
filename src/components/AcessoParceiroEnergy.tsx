import { useState } from "react";
import PartnerPortal from "./PartnerPortal";
import UserRegistrationForm from "./UserRegistrationForm";

const PARAMETROS_CONVITE = ["ref", "master", "indicador", "parceiro"];

/** Quem chega por um link de convite e ainda não entrou começa direto no cadastro. */
function telaInicial(): "entrar" | "criar" {
  try {
    const params = new URLSearchParams(window.location.search);
    const convite = PARAMETROS_CONVITE.some(nome => !!params.get(nome));
    const jaEntrou = sessionStorage.getItem("partner_authenticated") === "true";
    return convite && !jaEntrou ? "criar" : "entrar";
  } catch {
    return "entrar";
  }
}

/**
 * Entrada exclusiva da PROSFEC Energy (/parceiro-energy): entrar ou criar conta gratuita,
 * sem os planos e valores da assessoria financeira. Só é renderizada no navegador.
 */
export default function AcessoParceiroEnergy() {
  const [tela, setTela] = useState<"entrar" | "criar">(telaInicial);
  const voltarAoSite = () => { window.location.href = "/energiasolar"; };

  if (tela === "criar") {
    return <UserRegistrationForm modoEnergia onBackToHome={voltarAoSite} onGoToLogin={() => setTela("entrar")} />;
  }
  return <PartnerPortal modoEnergy onBackToHome={voltarAoSite} onCriarContaEnergy={() => setTela("criar")} />;
}
