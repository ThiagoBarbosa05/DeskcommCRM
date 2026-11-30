"use client";

/**
 * "PRONTO PARA ATENDER?" — o quadro no topo do editor do agente.
 *
 * A regra mora em `lib/ai/agents/prontidao-do-agente.ts`; aqui só se escreve a
 * frase de cada item e o botão que leva ao campo que resolve. É aviso: não
 * trava salvar nem publicar.
 */
import { Button } from "@/components/ui/button";
import { useT } from "@/hooks/i18n/useT";
import type { ItemDeProntidao, ResultadoDoItem } from "@/lib/ai/agents/prontidao-do-agente";
import { CheckCircle, Warning } from "@/lib/ui/icons";
import { cn } from "@/lib/utils";

interface Props {
  itens: ResultadoDoItem[];
  /** Leva ao campo do item; ausente = o item não tem para onde levar. */
  onIrPara: (item: ItemDeProntidao) => void;
}

export function ProntoParaAtender({ itens, onIrPara }: Props) {
  const t = useT();
  const faltando = itens.filter((i) => !i.ok).length;

  // Um literal por frase: o dicionário só conhece texto escrito na chamada de t().
  const frase = (item: ItemDeProntidao, ok: boolean): string => {
    switch (item) {
      case "nome":
        return ok ? t("Tem um nome") : t("Dê um nome ao agente");
      case "instrucoes":
        return ok
          ? t("Tem instruções escritas")
          : t("Escreva as instruções: diga o que ele faz, o que não faz e como deve falar");
      case "numero":
        return ok ? t("Tem um número para atender") : t("Escolha por qual número ele atende");
      case "fontes":
        return ok
          ? t("Tem de onde tirar as respostas")
          : t("Sem base de conhecimento nem ferramenta: ele só sabe o que está nas instruções");
      case "pessoa":
        return ok
          ? t("Sabe passar a conversa para uma pessoa")
          : t("Ligue a opção de passar para uma pessoa, para ele não travar o cliente");
      case "publicado":
        return ok ? t("Está publicado e atendendo") : t("Ainda é rascunho: publique para ele começar a atender");
    }
  };

  return (
    <section
      className={cn(
        "rounded-md border p-3",
        faltando === 0 ? "border-emerald-500/40" : "border-amber-500/40",
      )}
      aria-label={t("Pronto para atender?")}
      data-testid="pronto-para-atender"
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-sm font-medium">{t("Pronto para atender?")}</h3>
        <span className="text-xs text-muted-foreground">
          {faltando === 0 ? t("Tudo certo") : `${faltando} ${faltando === 1 ? t("ajuste") : t("ajustes")}`}
        </span>
      </div>
      <ul className="space-y-1">
        {itens.map(({ item, ok }) => (
          <li key={item} className="flex items-center gap-2 text-sm" data-item={item} data-ok={ok}>
            {ok ? (
              <CheckCircle className="size-4 shrink-0 text-emerald-500" aria-hidden />
            ) : (
              <Warning className="size-4 shrink-0 text-amber-500" aria-hidden />
            )}
            <span className={cn("flex-1", ok && "text-muted-foreground")}>{frase(item, ok)}</span>
            {!ok && item !== "publicado" ? (
              <Button type="button" size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => onIrPara(item)}>
                {t("Resolver")}
              </Button>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
