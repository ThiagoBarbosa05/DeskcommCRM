/**
 * "PRONTO PARA ATENDER?" — o que falta para o agente funcionar bem.
 *
 * Quem não conhece agentes de IA não sabe o que importa entre as seções do
 * editor. Esta regra responde a pergunta em itens: cada um diz se está certo e,
 * se não estiver, a tela leva ao campo que resolve. É aviso, não trava: o save
 * e a publicação continuam com as regras de sempre.
 *
 * Pura: recebe o estado da tela pronto.
 */

export type ItemDeProntidao = "nome" | "instrucoes" | "numero" | "fontes" | "pessoa" | "publicado";

export interface EntradaDaProntidao {
  nome: string;
  instrucoes: string;
  /** O texto padrão do formulário — instrução igual a ele é "não escrita". */
  instrucoesPadrao: string;
  numero: string;
  /** Números que chegam ao agente por roteador (contam como "tem número"). */
  numerosDoRoteador: number;
  basesDeConhecimento: number;
  ferramentas: number;
  chamaPessoa: boolean;
  /** `null` = agente ainda não criado (não há o que publicar). */
  publicado: boolean | null;
}

export interface ResultadoDoItem {
  item: ItemDeProntidao;
  ok: boolean;
}

/** Instrução curta demais não ensina nada ao agente. */
export const INSTRUCOES_MINIMAS = 80;

export function prontidaoDoAgente(e: EntradaDaProntidao): ResultadoDoItem[] {
  const instrucoes = e.instrucoes.trim();
  const itens: ResultadoDoItem[] = [
    { item: "nome", ok: e.nome.trim() !== "" },
    {
      item: "instrucoes",
      ok: instrucoes.length >= INSTRUCOES_MINIMAS && instrucoes !== e.instrucoesPadrao.trim(),
    },
    { item: "numero", ok: e.numero !== "" || e.numerosDoRoteador > 0 },
    { item: "fontes", ok: e.basesDeConhecimento > 0 || e.ferramentas > 0 },
    { item: "pessoa", ok: e.chamaPessoa },
  ];
  if (e.publicado !== null) itens.push({ item: "publicado", ok: e.publicado });
  return itens;
}
