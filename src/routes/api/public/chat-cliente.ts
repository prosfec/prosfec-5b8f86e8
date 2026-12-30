import { createFileRoute } from "@tanstack/react-router";

let app: import("@/lib/mini-express").MiniExpressApp | null = null;

// Ponte do link do cliente: o handler confere link ativo, e-mail e sessão assinada antes de qualquer leitura ou gravação.
async function handle({ request }: { request: Request }) {
  try {
    const { createExpressApp } = await import("@/lib/prosfec-server");
    const current = app ?? createExpressApp();
    app = current;
    return await current.handle(request);
  } catch {
    return Response.json({ error: "Atendimento indisponível. Tente novamente." }, { status: 503 });
  }
}
export const Route = createFileRoute("/api/public/chat-cliente")({ server: { handlers: { POST: handle } } });
