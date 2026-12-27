import { afterEach, describe, expect, it, vi } from "vitest";
import { abrirBuscaCnpjGoogle, montarBuscaCnpjGoogle } from "./janelaLateralGoogle";

afterEach(() => vi.unstubAllGlobals());

describe("pesquisa manual de CNPJ", () => {
  it("pesquisa pelo nome, cidade, estado e CNPJ", () => {
    const url = new URL(montarBuscaCnpjGoogle('  Mercado “Central”  ', "São Luís", "MA"));
    expect(url.origin).toBe("https://www.google.com");
    expect(url.searchParams.get("q")).toBe('"Mercado Central" São Luís MA CNPJ');
  });

  it("abre uma janela lateral reutilizável no computador, sem consultar IA", () => {
    const focus = vi.fn();
    const open = vi.fn(() => ({ focus }));
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    vi.stubGlobal("window", {
      innerWidth: 1280,
      matchMedia: () => ({ matches: false }),
      screen: { availWidth: 1920, availHeight: 1080 },
      open,
    });
    abrirBuscaCnpjGoogle("Mercado Central", "São Luís", "MA");
    expect(open).toHaveBeenCalledWith(
      montarBuscaCnpjGoogle("Mercado Central", "São Luís", "MA"),
      "PROSFEC_GOOGLE_SEARCH",
      expect.stringContaining("popup=yes,width=500,height=1080,left=1420,top=0"),
    );
    expect(focus).toHaveBeenCalledOnce();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("abre uma nova aba no celular", () => {
    const open = vi.fn();
    vi.stubGlobal("window", { innerWidth: 390, open });
    abrirBuscaCnpjGoogle("Mercado Central");
    expect(open).toHaveBeenCalledWith(montarBuscaCnpjGoogle("Mercado Central"), "_blank", "noopener");
  });

  it("usa uma nova aba se a janela lateral for bloqueada", () => {
    const open = vi.fn(() => null);
    vi.stubGlobal("window", {
      innerWidth: 1280,
      matchMedia: () => ({ matches: false }),
      open,
    });
    abrirBuscaCnpjGoogle("Mercado Central");
    expect(open).toHaveBeenCalledTimes(2);
    expect(open).toHaveBeenLastCalledWith(montarBuscaCnpjGoogle("Mercado Central"), "_blank", "noopener");
  });
});