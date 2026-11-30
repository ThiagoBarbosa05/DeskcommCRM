import { redirect } from "next/navigation";

import { requireAuth, resolveActiveOrg } from "@/lib/auth/server";
import { ROLE_RANK } from "@/lib/auth/types";
import { listSelectableChannels } from "@/lib/channels/selectable";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { idsDosProvedoresOferecidos } from "@/lib/ai/pontos/provedores-oferecidos";
import type { CredentialRow } from "@/hooks/ai/useCredentials";
import type { MaterialDoAcervo } from "../[id]/_components/BasesDoAgente";

import { lerAmbiente } from "@/lib/instalacao/ambiente";
import { fusoUtilizavel } from "@/lib/tempo/fusos";
import { skillsDisponiveis } from "@/lib/ai/skills/skills-do-agente";

import { CriarAgente } from "./_components/CriarAgente";

export const dynamic = "force-dynamic";

const CREDENTIAL_COLUMNS =
  "id, organization_id, provider, label, api_key_last4, validated_at, validation_error, models_available, is_active, created_by, created_at, updated_at";

/**
 * Os provedores cuja chave veio na INSTALAÇÃO (`.env`), não da tela de
 * Credenciais.
 *
 * Sai de `lerAmbiente`, a mesma leitura que o retrato da instalação usa — uma
 * segunda lista de nomes de variável divergiria no dia em que um provedor novo
 * entrasse.
 */
function provedoresDaInstalacao(): string[] {
  const a = lerAmbiente();
  return Object.entries(a.chavesDeProvedor)
    .filter(([, tem]) => tem)
    .map(([id]) => id);
}

export default async function NewAgentPage({
  searchParams,
}: {
  searchParams: Promise<{ modelo?: string }>;
}) {
  const { modelo } = await searchParams;
  const user = await requireAuth();
  const activeOrg = await resolveActiveOrg(user);
  if (!activeOrg) redirect("/app");
  if (ROLE_RANK[activeOrg.role] < ROLE_RANK.admin) {
    redirect("/403");
  }

  const supabase = await createClient();
  const [orgRes, credentialsRes, channelSessions, acervoRes] = await Promise.all([
    // O provedor que a organização JÁ usa: sem ele, o agente novo nascia
    // `anthropic` e o formulário pedia "Cadastrar credencial anthropic" para
    // quem só tem chave da OpenAI.
    supabase.from("organizations").select("settings").eq("id", activeOrg.orgId).maybeSingle(),
    supabase
      .from("ai_provider_credentials_safe")
      .select(CREDENTIAL_COLUMNS)
      .eq("organization_id", activeOrg.orgId),
    listSelectableChannels(supabase, activeOrg.orgId),
    // O acervo vem com a página, como na edição: sem ele a criação dizia
    // "nenhum material" a quem já tinha documento pronto, e o modelo escolhido
    // nascia sem poder marcar de onde tirar as respostas.
    supabase
      .from("ai_knowledge_sources")
      .select("id, name, source_type, chunks_count, last_index_status, is_active")
      .eq("organization_id", activeOrg.orgId)
      .eq("is_active", true)
      .order("created_at", { ascending: true }),
  ]);

  const credentials = (credentialsRes.data ?? []) as CredentialRow[];
  const llmDaOrg = (
    orgRes.data?.settings as { llm?: { provider?: string } } | null
  )?.llm;

  return (
    <div className="flex h-full flex-col gap-6 p-6">
      <CriarAgente
        modeloInicial={modelo}
        credentials={credentials}
        provedoresDaInstalacao={provedoresDaInstalacao()}
        provedoresOferecidos={await idsDosProvedoresOferecidos(createAdminClient())}
        provedorPadrao={llmDaOrg?.provider}
        channelSessions={channelSessions}
        materiais={(acervoRes.data ?? []) as unknown as MaterialDoAcervo[]}
        skills={await skillsDisponiveis(createAdminClient(), activeOrg.orgId)}
        organizationTimezone={fusoUtilizavel(activeOrg.timezone)}
      />
    </div>
  );
}
