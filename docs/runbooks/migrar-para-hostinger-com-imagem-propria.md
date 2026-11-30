# Migrar o DeskcommCRM para a Hostinger usando a imagem do meu fork

Este manual leva a instalação da VM da Azure para uma VPS da Hostinger. Ele mantém duas coisas:

- **A imagem do app** vem do seu fork (`ghcr.io/thiagobarbosa05/...`), não do repositório principal (`ghcr.io/melgarafael/...`).
- **As migrations** (mudanças no banco) vêm do `supabase/baseline.sql` do seu fork.

> **Regra de ouro:** na VPS, **não** rode `update.sh` nem o botão "Atualizar agora". O `update.sh` regrava `APP_IMAGE`, `WORKER_IMAGE` e `SCHEDULER_IMAGE` no `.env` para as imagens do repositório principal (`ghcr.io/melgarafael`), e você voltaria a rodar o app sem as suas mudanças. Atualize sempre pelo passo 7.

---

## 0. Antes de começar

Tenha em mãos:

- Acesso SSH à VM da Azure (para o backup) e à VPS da Hostinger.
- O domínio (`deskcommcrm.grandcrub2b.com`) e acesso ao DNS dele.
- As imagens do fork publicadas. O workflow do GitHub publica estas três:
  - `ghcr.io/thiagobarbosa05/deskcommcrm:latest`
  - `ghcr.io/thiagobarbosa05/deskcomm-worker:latest`
  - `ghcr.io/thiagobarbosa05/deskcomm-scheduler:latest`
- Os pacotes visíveis para a VPS:
  - **Opção A (mais simples):** os três pacotes estão **públicos** em GitHub → seu perfil → Packages → cada pacote → Package settings → Change visibility.
  - **Opção B:** os pacotes ficam privados, e a VPS faz login com um token (veja o passo 3).

---

## 1. Fazer o backup na Azure

Na VM atual:

```bash
cd ~/deskcommcrm
bash hostgator-setup-kit/backup.sh
ls -lh backups/        # anote o nome do arquivo mais novo, ex.: db-20261201-030000.sql.gz
```

Copie também o `.env`. Ele guarda as senhas, as chaves e o `JWT_SECRET`, e sem ele o backup não volta a funcionar. No seu computador:

```powershell
scp -i deskcommcrm_key.pem azureuser@48.216.216.33:~/deskcommcrm/.env .\env-azure.bak
scp -i deskcommcrm_key.pem "azureuser@48.216.216.33:~/deskcommcrm/backups/db-*.sql.gz" .\
```

> O `.env` contém segredos: guarde-o fora de pastas sincronizadas e **nunca** faça commit dele.

---

## 2. Preparar a VPS da Hostinger com o **seu fork**

Escolha uma VPS Ubuntu com Docker. Se for um template da Hostinger com Traefik ou Coolify, veja a observação do passo 4.

```bash
sudo apt update && sudo apt install -y git
git clone https://github.com/ThiagoBarbosa05/DeskcommCRM.git ~/deskcommcrm
cd ~/deskcommcrm
git remote -v        # tem de mostrar ThiagoBarbosa05, nunca melgarafael
```

Clonar o **fork**, e não o repositório principal, é o que garante que o `supabase/baseline.sql` traga as suas migrations.

---

## 3. Instalar e apontar para as imagens do fork

Rode o instalador do kit, que é o mesmo usado na Azure:

```bash
bash hostgator-setup-kit/install-single-server.sh
```

Responda com o mesmo domínio. Ao terminar, edite o `.env` e troque as imagens:

```bash
nano .env
```

```env
APP_IMAGE="ghcr.io/thiagobarbosa05/deskcommcrm:latest"
WORKER_IMAGE="ghcr.io/thiagobarbosa05/deskcomm-worker:latest"
SCHEDULER_IMAGE="ghcr.io/thiagobarbosa05/deskcomm-scheduler:latest"
APP_PULL_POLICY="always"
WORKER_PULL_POLICY="always"
SCHEDULER_PULL_POLICY="always"
```

`always` é necessário porque `latest` é uma tag móvel: sem isso, o Docker não baixa a imagem nova.

Se você escolheu a **opção B** (pacotes privados), faça o login uma vez. O token é um *classic token* do GitHub com permissão `read:packages`:

```bash
echo SEU_TOKEN | docker login ghcr.io -u ThiagoBarbosa05 --password-stdin
```

Para manter os dados da Azure, copie do `env-azure.bak` para o `.env` novo **os segredos do banco e da autenticação**: `POSTGRES_PASSWORD`, `JWT_SECRET`, `ANON_KEY`, `SERVICE_ROLE_KEY` e a chave de criptografia do app, se houver. Também as chaves de IA (`OPENAI_API_KEY` etc.). Compare os dois arquivos com calma: as linhas que existem nos dois são as que devem ficar com o valor antigo.

---

## 4. Subir

```bash
C="docker compose -f docker-compose.prod.yml -f docker-compose.single-server.yml --env-file .env"
$C pull app worker scheduler
$C up -d
$C ps
```

> **VPS da Hostinger com Traefik ou Coolify já instalado:** não use o Caddy do single-server. Todo `up -d` deve levar também `-f docker-compose.traefik.yml`. Sem esse arquivo, o domínio responde `404 page not found` mesmo com o contêiner "healthy". Veja `docs/runbooks/deploy.md`.

Confira que a imagem é a sua:

```bash
docker inspect -f '{{.Config.Image}}' deskcommcrm-app-1     # ghcr.io/thiagobarbosa05/deskcommcrm:latest
```

---

## 5. Restaurar os dados da Azure

Envie o backup para a VPS e restaure. O `restore.sh` só aceita um banco **vazio**, que é o caso logo depois da instalação:

```powershell
scp .\db-20261201-030000.sql.gz usuario@IP_DA_HOSTINGER:~/deskcommcrm/backups/
```

```bash
cd ~/deskcommcrm
bash hostgator-setup-kit/restore.sh backups/db-20261201-030000.sql.gz
```

Se ele recusar dizendo que o banco já tem tabelas, é porque o instalador já criou o schema. Nesse caso, pare e me chame antes de apagar qualquer coisa.

Logo em seguida, aplique as migrations do fork por cima (passo 6). O backup pode ser de uma versão anterior ao código atual.

---

## 6. Aplicar as migrations (o `baseline.sql` do fork)

Neste projeto, as migrations chegam a uma instalação pelo **`supabase/baseline.sql`**. Os arquivos de `supabase/migrations/` não sobem um banco do zero. O baseline pode ser reaplicado quantas vezes for preciso: ele só cria o que falta e corrige o que mudou.

```bash
cd ~/deskcommcrm
git pull                                    # traz o baseline.sql mais novo do fork
docker exec -i deskcommcrm-supabase-db-1 \
  psql -U postgres -d postgres -q -f - < supabase/baseline.sql > baseline-apply.log 2>&1
grep -iE 'ERROR|FATAL' baseline-apply.log | head -20
```

- **Nenhuma linha no `grep`:** o banco está em dia.
- **Algumas linhas de `already exists` ou `does not exist, skipping`:** são normais.
- **Outros erros:** rode o comando de novo uma vez. O baseline tem dependências entre partes, e uma segunda passada costuma resolver. Se o erro continuar, guarde o `baseline-apply.log` e me chame.

Depois reinicie o app, para ele ler o schema novo:

```bash
$C up -d app worker scheduler
```

---

## 7. Fluxo de atualização (o que substitui o `update.sh`)

A cada mudança:

1. Commit → push → PR no fork → merge.
2. Rode o workflow que publica as imagens no GHCR e espere terminar.
3. Na VPS:

```bash
cd ~/deskcommcrm
git pull                                          # código e baseline novos
C="docker compose -f docker-compose.prod.yml -f docker-compose.single-server.yml --env-file .env"
$C pull app worker scheduler
# Só se o PR trouxe mudança de banco (arquivo novo em supabase/migrations/):
docker exec -i deskcommcrm-supabase-db-1 psql -U postgres -d postgres -q -f - < supabase/baseline.sql > baseline-apply.log 2>&1
grep -iE 'ERROR|FATAL' baseline-apply.log | head
$C up -d app worker scheduler
```

Aplique o baseline **antes** do `up -d`, para o app novo já encontrar as colunas de que precisa.

---

## 8. Verificar e trocar o DNS

Ainda pelo IP da Hostinger, antes de mudar o DNS:

```bash
curl -s -o /dev/null -w '%{http_code}\n' -H 'Host: deskcommcrm.grandcrub2b.com' http://127.0.0.1/
```

Depois mude o registro **A** do domínio para o IP da Hostinger e espere a propagação. Então confira:

```bash
curl -s -o /dev/null -w '/ %{http_code}\n'    https://deskcommcrm.grandcrub2b.com/      # 200
curl -s -o /dev/null -w '/app %{http_code}\n' https://deskcommcrm.grandcrub2b.com/app   # 307
```

O 307 em `/app` é a prova de que quem responde é o app. Um 200 sozinho poderia vir de qualquer coisa.

Por último, entre no CRM e confira:

- [ ] O login funciona com os usuários antigos.
- [ ] Os agentes, os setores e a base de conhecimento estão lá.
- [ ] Em **Conexões**, os números do WhatsApp estão conectados. Se algum aparecer desconectado, leia o QR Code de novo: a sessão do WAHA fica no disco da VM antiga e pode não ter vindo com o backup.
- [ ] A Azure pode ser desligada só **depois** de alguns dias rodando bem na Hostinger.

---

## Resumo do que não fazer

| Não faça | Por quê |
|---|---|
| `update.sh` ou "Atualizar agora" | Volta as imagens para `ghcr.io/melgarafael` e você perde as suas mudanças |
| Clonar `melgarafael/DeskcommCRM` na VPS | O `baseline.sql` não teria as suas migrations |
| Aplicar arquivos de `supabase/migrations/` um por um | A cadeia não é feita para isso; quem atualiza o banco é o `baseline.sql` |
| `up -d` sem `docker-compose.traefik.yml` numa VPS com Traefik | O domínio inteiro passa a responder 404 |
| Commit do `.env` | Ele contém todas as senhas e chaves |
