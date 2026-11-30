"use client";

/**
 * NOVO AGENTE EM DOIS PASSOS: primeiro "para que ele serve?", depois o editor.
 *
 * O modelo escolhido só preenche o formulário (`modelosDeAgente`); trocar de
 * ideia volta à escolha. O formulário é o mesmo da edição, com o mesmo save.
 */
import * as React from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useT } from "@/hooks/i18n/useT";
import { modelosDeAgente, type ModeloDeAgente } from "@/lib/ai/agents/modelos-de-agente";
import { ArrowRight } from "@/lib/ui/icons";

import { AgentForm } from "../../[id]/_components/AgentForm";

type PropsDoFormulario = Omit<Extract<React.ComponentProps<typeof AgentForm>, { mode: "create" }>, "modelo" | "mode"> & {
  /** `?modelo=<id>` na URL: abre direto no formulário desse modelo. */
  modeloInicial?: string;
};

export function CriarAgente({ modeloInicial, ...props }: PropsDoFormulario) {
  const t = useT();
  const modelos = React.useMemo(() => modelosDeAgente(t), [t]);
  const [escolhido, setEscolhido] = React.useState<ModeloDeAgente | null>(
    () => modelos.find((m) => m.id === modeloInicial) ?? null,
  );

  if (escolhido) {
    return (
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-3 text-sm">
          <span>
            {t("Modelo")}: <strong>{escolhido.rotulo}</strong>
          </span>
          <Button type="button" size="sm" variant="ghost" onClick={() => setEscolhido(null)}>
            {t("Trocar modelo")}
          </Button>
        </div>
        <AgentForm key={escolhido.id} {...props} mode="create" modelo={escolhido} />
      </div>
    );
  }

  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col gap-4" data-testid="escolher-modelo">
      <div className="space-y-1">
        <h2 className="text-lg font-semibold">{t("Para que serve este agente?")}</h2>
        <p className="text-sm text-muted-foreground">
          {t("Escolha o mais parecido. O agente já vem com instruções prontas, e você ajusta tudo depois.")}
        </p>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {modelos.map((m) => (
          <Card
            key={m.id}
            role="button"
            tabIndex={0}
            data-modelo={m.id}
            onClick={() => setEscolhido(m)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setEscolhido(m);
              }
            }}
            className="group flex cursor-pointer flex-col gap-1 p-4 transition-colors hover:border-accent focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="flex items-center justify-between gap-2 text-sm font-medium">
              {m.rotulo}
              <ArrowRight className="size-4 shrink-0 text-muted-foreground group-hover:text-accent" aria-hidden />
            </span>
            <span className="text-xs text-muted-foreground">{m.descricao}</span>
          </Card>
        ))}
      </div>
    </section>
  );
}
