import { createFileRoute, redirect } from "@tanstack/react-router";

// Endereço antigo: leva para a entrada exclusiva da PROSFEC Energy mantendo o convite (?ref=...).
export const Route = createFileRoute("/representantecomercial")({
  beforeLoad: ({ location }) => {
    throw redirect({ href: `/parceiro-energy${location.searchStr}`, statusCode: 301 });
  },
});
