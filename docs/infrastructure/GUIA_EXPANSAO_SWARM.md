# 🐳 Guia de Expansão Docker Swarm & Supabase Dedicado

Este guia descreve como adicionar um novo servidor ao cluster Swarm existente via Portainer e "pinar" (fixar) o Supabase para rodar exclusivamente nesse novo nó.

---

## 🏗️ 1. Adicionando um Novo Servidor ao Swarm

Para expandir sua infraestrutura, você precisa conectar o novo servidor (Worker) ao servidor principal (Manager).

### Passo 1: Preparar o Novo Servidor
1. Instale o Docker no novo servidor (Hetzner VPS, etc).
2. Certifique-se de que as portas **2377 (TCP)**, **7946 (TCP/UDP)** e **4789 (UDP)** estão liberadas no Firewall entre os dois servidores.

### Passo 2: Obter o Token de Join (no Manager)
1. Acesse o **Portainer**.
2. Vá em **Swarm** > **Cluster**.
3. Clique em **Copy Join Token** (selecione "Worker").
   - *Alternativa via terminal no Manager:* `docker swarm join-token worker`

### Passo 3: Conectar o Novo Nó
1. Acesse o terminal do **Novo Servidor** (SSH).
2. Cole o comando copiado. Exemplo:
   ```bash
   docker swarm join --token SWMTKN-1-xyz... 5.78.64.68:2377
   ```
3. Se tudo der certo, você verá: `This node joined a swarm as a worker.`

---

## 🏷️ 2. Rotulando o Nó (Labels)

Para dizer ao Portainer onde rodar o Supabase, usamos **Labels**. Isso cria um identificador lógico para o servidor.

1. No **Portainer**, vá em **Swarm** > **Node list**.
2. Você verá o novo nó na lista. Clique no nome dele (ex: `vps-supabase`).
3. Em **Node labels**, adicione:
   - **Name:** `type`
   - **Value:** `database`
4. Clique em **Apply changes**.

*Agora este servidor é oficialmente do tipo "database".*

---

## 📌 3. Instalando Supabase no Nó Específico (Placement Constraints)

Agora configuramos a Stack do Supabase para obedecer a essa regra.

1. No **Portainer**, vá em **Stacks**.
2. Crie uma nova Stack ("Add stack") ou edite a existente.
3. No arquivo `docker-compose.yml` (Web editor), adicione a seção `deploy` em **TODOS** os serviços que você quer mover (studio, kong, auth, db, etc).

### Exemplo de Configuração (`docker-compose.yml`)

```yaml
version: "3.8"

services:
  db:
    image: supabase/postgres:15.1.0.147
    # ... outras configs ...
    deploy:
      mode: replicated
      replicas: 1
      placement:
        constraints:
          - node.labels.type == database

  studio:
    image: supabase/studio:20240101-xyz
    # ... outras configs ...
    deploy:
      mode: replicated
      replicas: 1
      placement:
        constraints:
          - node.labels.type == database
```

### Explicação
- `node.labels.type == database`: O Docker Swarm vai procurar um nó que tenha a label `type` com valor `database` e forçar o container a rodar lá.
- Se o nó cair, o serviço **não** sobe em outro lugar (a menos que você tenha outro nó com a mesma label).

---

## 🔄 4. Migração (Se já estiver rodando)

Se o Supabase já estiver rodando no Manager e você quiser mover:

1. **Faça Backup do Banco de Dados!**
   - Mover o container `db` pode não mover os dados se você estiver usando volumes locais (host path).
   - Se estiver usando volumes nomeados do Docker (`volumes: db-data:`), eles **NÃO** viajam entre servidores automaticamente.

   > [!WARNING]
   > **Cuidado com Volumes Locais:** Em Docker Swarm, volumes padrão ficam presos ao disco do servidor onde foram criados.

   **Solução Recomendada para Migração:**
   1. Pare a Stack atual.
   2. Faça dump do banco (`pg_dump`).
   3. Suba a Stack no novo nó (vazio).
   4. Restaure o dump no novo nó.

   **Alternativa com NFS/Storage Compartilhado:**
   - Se você tiver um Storage Box da Hetzner montado nos dois servidores, aponte o volume para lá. Assim os dados são acessíveis de qualquer nó.

---

## ✅ Resumo da Arquitetura Final

- **Manager (Principal):** Roda Portainer, Traefik, Apps leves, N8N.
- **Worker (Novo):** Roda exclusivamente o Supabase (Banco, Auth, Realtime).

Isso garante que o processamento pesado do banco não afete o N8N e vice-versa.
