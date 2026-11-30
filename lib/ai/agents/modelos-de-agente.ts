/**
 * MODELOS DE AGENTE — o "para que ele serve?" do Novo agente.
 *
 * Quem cria um agente sem saber o que é prompt, ferramenta ou handoff começa
 * por um objetivo, e o modelo preenche o formulário com instruções e escolhas
 * que funcionam. O modelo SÓ preenche o estado inicial do formulário: o save é
 * o mesmo, a versão gravada é a mesma, e tudo continua editável.
 *
 * Regras:
 *   - texto sem marca e sem nicho fixo ("produtos", nunca "vinhos");
 *   - nenhum modelo liga escrita: os padrões só mexem em interruptores de
 *     conversa (propostas, fotos, voz, chamar pessoa);
 *   - os textos passam por `t()` com o literal escrito aqui, porque o dicionário
 *     só conhece frase escrita na chamada.
 */

/** Os interruptores que um modelo pode preencher — todos de conversa, nenhum de escrita. */
export interface PadroesDoModelo {
  handoff_tool_enabled?: boolean;
  proposal_ai_draft_enabled?: boolean;
  image_vision_enabled?: boolean;
  voz_enabled?: boolean;
}

export interface ModeloDeAgente {
  id: "produtos" | "historico-de-compras" | "eventos" | "lojas" | "em-branco";
  /** Título do cartão. */
  rotulo: string;
  /** Uma frase: o que o agente faz. */
  descricao: string;
  /** Nome sugerido para o agente; "" no modelo em branco. */
  nome: string;
  /** Instruções iniciais; `null` = as instruções padrão do formulário. */
  instrucoes: string | null;
  padroes: PadroesDoModelo;
}

export const CHAVES_DOS_PADROES: ReadonlyArray<keyof PadroesDoModelo> = [
  "handoff_tool_enabled",
  "proposal_ai_draft_enabled",
  "image_vision_enabled",
  "voz_enabled",
];

export function modelosDeAgente(t: (texto: string) => string): ModeloDeAgente[] {
  return [
    {
      id: "produtos",
      rotulo: t("Tirar dúvidas sobre produtos"),
      descricao: t("Explica produtos, compara opções e recomenda o que combina com o cliente."),
      nome: t("Atendente de produtos"),
      instrucoes: t(
        "Você atende clientes que querem conhecer nossos produtos. Entenda o que a pessoa procura fazendo uma pergunta por vez. Recomende no máximo três opções, explicando em poucas palavras por que cada uma combina com o que ela pediu. Use só as informações da base de conhecimento e das ferramentas: se não souber preço, estoque ou prazo, diga que vai confirmar e passe para uma pessoa. Seja educado, direto e use mensagens curtas.",
      ),
      padroes: { handoff_tool_enabled: true, proposal_ai_draft_enabled: false, image_vision_enabled: true },
    },
    {
      id: "historico-de-compras",
      rotulo: t("Recomendar pelo histórico de compras"),
      descricao: t("Olha o que o cliente já comprou e sugere o próximo produto."),
      nome: t("Recomendações para clientes"),
      instrucoes: t(
        "Você ajuda clientes que já compraram conosco. Antes de recomendar, consulte o histórico de compras do cliente pelas ferramentas disponíveis. Sugira produtos que complementem o que ele já tem, citando a compra anterior de forma natural. Nunca invente compras, preços ou promoções: use só o que as ferramentas e a base de conhecimento mostrarem. Se o cliente quiser comprar ou tiver um problema com pedido, passe para uma pessoa.",
      ),
      padroes: { handoff_tool_enabled: true, proposal_ai_draft_enabled: false },
    },
    {
      id: "eventos",
      rotulo: t("Responder sobre eventos"),
      descricao: t("Informa datas, locais, horários e como participar dos eventos."),
      nome: t("Informações de eventos"),
      instrucoes: t(
        "Você responde perguntas sobre os nossos eventos: datas, horários, local, programação e como participar. Use só as informações da base de conhecimento e das ferramentas. Se a pessoa perguntar de um evento que você não encontra, diga que não tem essa informação e ofereça passar para uma pessoa. Responda em mensagens curtas e confirme a data e o horário sempre que falar de um evento.",
      ),
      padroes: { handoff_tool_enabled: true, proposal_ai_draft_enabled: false },
    },
    {
      id: "lojas",
      rotulo: t("Funcionamento das lojas"),
      descricao: t("Responde endereço, horário de funcionamento e contato de cada loja."),
      nome: t("Informações das lojas"),
      instrucoes: t(
        "Você informa como funcionam as nossas lojas: endereço, horário de funcionamento, telefone e formas de chegar. Pergunte de qual cidade ou bairro a pessoa fala quando houver mais de uma loja. Use só as informações da base de conhecimento e das ferramentas; nunca invente horário de feriado. Se a pessoa precisar de algo além disso, passe para uma pessoa.",
      ),
      padroes: { handoff_tool_enabled: true, proposal_ai_draft_enabled: false, voz_enabled: false },
    },
    {
      id: "em-branco",
      rotulo: t("Começar do zero"),
      descricao: t("Um agente vazio, para quem já sabe o que quer configurar."),
      nome: "",
      instrucoes: null,
      padroes: {},
    },
  ];
}
