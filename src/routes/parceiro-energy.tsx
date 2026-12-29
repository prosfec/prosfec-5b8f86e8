import { createFileRoute, ClientOnly } from "@tanstack/react-router";
import { lazy, Suspense } from "react";

const AcessoParceiroEnergy = lazy(() => import("@/components/AcessoParceiroEnergy"));

const TITLE = "Portal do Assessor de Energia | PROSFEC Energy";
const DESCRIPTION =
  "Entre ou crie sua conta gratuita na PROSFEC Energy: parceria comercial autônoma em energia solar, sem taxa de adesão e sem mensalidade.";
const URL = "https://prosfec.com.br/parceiro-energy";

export const Route = createFileRoute("/parceiro-energy")({
  component: ParceiroEnergyPage,
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:url", content: URL },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: URL }],
  }),
});

function ParceiroEnergyPage() {
  const fallback = <div className="min-h-screen bg-slate-900" />;
  return (
    <ClientOnly fallback={fallback}>
      <Suspense fallback={fallback}>
        <AcessoParceiroEnergy />
      </Suspense>
    </ClientOnly>
  );
}
