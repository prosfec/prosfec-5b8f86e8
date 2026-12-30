import { createFileRoute, ClientOnly } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import energyOg from "@/assets/og-prosfec-energy.jpg.asset.json";

const ChatClienteEnergia = lazy(() => import("@/components/ChatClienteEnergia"));

const TITLE = "Acompanhe seu atendimento | PROSFEC Energy";
const DESCRIPTION = "Acompanhamento do atendimento PROSFEC Energy: conversa com a equipe, pendências, documentos e propostas em um só lugar.";
const IMG = `https://prosfec.com.br${energyOg.url}`;

export const Route = createFileRoute("/chat-cliente/$codigo")({
  component: ChatClientePage,
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { name: "robots", content: "noindex, nofollow" },
      { name: "referrer", content: "no-referrer" },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:image", content: IMG },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: IMG },
    ],
  }),
});

function ChatClientePage() {
  const { codigo } = Route.useParams();
  const fallback = <div className="chat-cliente" />;
  return (
    <ClientOnly fallback={fallback}>
      <Suspense fallback={fallback}>
        <ChatClienteEnergia token={codigo} />
      </Suspense>
    </ClientOnly>
  );
}
