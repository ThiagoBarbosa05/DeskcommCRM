import { describe, expect, it } from "vitest";

import { CHAVES_DOS_PADROES, modelosDeAgente } from "./modelos-de-agente";
import { prontidaoDoAgente } from "./prontidao-do-agente";

const t = (s: string) => s;

describe("modelos de agente", () => {
  const modelos = modelosDeAgente(t);

  it("ids únicos e o último é começar do zero", () => {
    expect(new Set(modelos.map((m) => m.id)).size).toBe(modelos.length);
    expect(modelos.at(-1)?.id).toBe("em-branco");
  });

  it("todo padrão é um interruptor de conversa conhecido; nenhum liga escrita", () => {
    for (const m of modelos) {
      for (const chave of Object.keys(m.padroes)) {
        expect(CHAVES_DOS_PADROES).toContain(chave);
      }
    }
  });

  it("todo modelo com instruções tem nome e instruções que passam na prontidão", () => {
    for (const m of modelos.filter((x) => x.instrucoes !== null)) {
      expect(m.nome).not.toBe("");
      const itens = prontidaoDoAgente({
        nome: m.nome,
        instrucoes: m.instrucoes ?? "",
        instrucoesPadrao: "x",
        numero: "",
        numerosDoRoteador: 0,
        basesDeConhecimento: 0,
        ferramentas: 0,
        chamaPessoa: true,
        publicado: null,
      });
      expect(itens.find((i) => i.item === "instrucoes")?.ok).toBe(true);
    }
  });
});

describe("prontidão do agente", () => {
  const base = {
    nome: "Agente",
    instrucoes: "a".repeat(100),
    instrucoesPadrao: "padrão",
    numero: "n1",
    numerosDoRoteador: 0,
    basesDeConhecimento: 1,
    ferramentas: 0,
    chamaPessoa: true,
    publicado: true as boolean | null,
  };
  const falta = (e: Partial<typeof base>) =>
    prontidaoDoAgente({ ...base, ...e }).filter((i) => !i.ok).map((i) => i.item);

  it("tudo certo: nada falta", () => {
    expect(falta({})).toEqual([]);
  });

  it("instrução padrão ou curta não conta", () => {
    expect(falta({ instrucoes: "padrão" })).toEqual(["instrucoes"]);
    expect(falta({ instrucoes: "curta" })).toEqual(["instrucoes"]);
  });

  it("número pelo roteador conta; ferramenta conta como fonte", () => {
    expect(falta({ numero: "", numerosDoRoteador: 1, basesDeConhecimento: 0, ferramentas: 2 })).toEqual([]);
  });

  it("sem fonte, sem pessoa e rascunho aparecem", () => {
    expect(falta({ basesDeConhecimento: 0, chamaPessoa: false, publicado: false })).toEqual([
      "fontes",
      "pessoa",
      "publicado",
    ]);
  });

  it("agente ainda não criado não tem o item publicado", () => {
    expect(prontidaoDoAgente({ ...base, publicado: null }).map((i) => i.item)).not.toContain("publicado");
  });
});
