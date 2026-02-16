# Guia de Deploy - Prospera Nexus

Este guia descreve como colocar a aplicação Frontend e Backend no ar usando Docker Swarm e Portainer.

## 🔒 Segurança e Firewall (Padrão Ouro)

Para garantir a segurança do servidor:

1.  **NÃO exponha a porta 3000** (ou qualquer outra porta de aplicação) no firewall do seu VPS/Cloud.
2.  Mantenha abertas **APENAS as portas 80 (HTTP) e 443 (HTTPS)**.
3.  O tráfego chega no Traefik (que escuta na 80/443) e ele roteia internamente para os containers através da rede privada `network_swarm_public`.
4.  Nossos arquivos `.yaml` **não** possuem a seção `ports:`, garantindo que os containers fiquem isolados da internet pública.

---

## 1. Build das Imagens (Scripts Automatizados)

Criei scripts PowerShell na raiz do projeto para facilitar o processo. Eles fazem o versionamento automático, build e push.

### Frontend
```powershell
.\deploy-frontend.ps1
# Opcional: .\deploy-frontend.ps1 -Type Major (para versões grandes)
```

### Backend
```powershell
.\deploy-backend.ps1
```

*(Caso prefira fazer manualmente, os comandos Docker continuam válidos abaixo)*

### Manual (Frontend)
```bash
pnpm run build
docker build -t cazzula/prospera-uni-nexus:latest .
docker push cazzula/prospera-uni-nexus:latest
```

### Manual (Backend)
```bash
cd backend
docker build -t cazzula/prospera-uni-nexus-api:latest .
docker push cazzula/prospera-uni-nexus-api:latest
```

---

## 2. Deploy no Portainer

Como você optou por stacks separados, execute esse processo duas vezes:

### Deploy do Frontend
1. Vá em **Stacks** > **Add stack**.
2. Nomeie como `prospera_nexus_front`.
3. Cole o conteúdo de `deploy/stack-frontend.yaml`.
4. Clique em **Deploy the stack**.

### Deploy do Backend
1. Vá em **Stacks** > **Add stack**.
2. Nomeie como `prospera_nexus_back`.
3. Cole o conteúdo de `deploy/stack-backend.yaml`.
4. Defina as **Environment variables**:

| Variável | Descrição | Exemplo |
|----------|-----------|---------|
| `DATABASE_URL` | String de conexão PostgreSQL (Prisma) | `postgresql://...` |
| `SUPABASE_URL` | URL do Projeto Supabase | `https://...` |
| `SUPABASE_KEY` | Chave de Serviço (Service Role) | `eyJ...` |
| `EVOLUTION_API_URL` | (Opcional) | `...` |
| `EVOLUTION_API_KEY` | (Opcional) | `...` |

5. Clique em **Deploy the stack**.

---

## 3. URLs de Acesso

*   **Frontend**: `https://nexus.chatprospero.com.br`
*   **Backend API**: `https://nexus-api.chatprospero.com.br`
