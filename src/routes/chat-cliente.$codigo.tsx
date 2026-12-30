import { createFileRoute, ClientOnly } from "@tanstack/react-router";
import { lazy, Suspense } from "react";

const ChatClienteEnergia = lazy(() => import("@/components/ChatClienteEnergia"));

const TITLE = "Acompanhe seu atendimento | PROSFEC Energy";
const DESCRIPTION = "Acompanhamento do atendimento PROSFEC Energy: conversa com a equipe, pendências, documentos e propostas em um só lugar.";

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
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

function ChatClientePage() {
  const { codigo } = Route.useParams();
  const fallback = <div className="dark chat-cliente" />;
  return (
    <ClientOnly fallback={fallback}>
      <Suspense fallback={fallback}>
        <ChatClienteEnergia token={codigo} />
      </Suspense>
    </ClientOnly>
  );
}
