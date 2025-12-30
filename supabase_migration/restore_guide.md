# Guia de Restauração para Novo Projeto

Este guia explica como aplicar o backup que você gerou em um novo projeto Supabase.

## Pré-requisitos
1. Criar o novo projeto no Dashboard do Supabase.
2. Copiar a **Project Ref** do novo projeto.
3. Obter a **Database Password** do novo projeto.

## Passo a Passo

### 1. Preparar o Ambiente e Projeto de Destino
1. Crie o novo projeto no Dashboard do Supabase.
2. **CRÍTICO:** Vá em *Database -> Extensions* e habilite as seguintes extensões:
   - `uuid-ossp`
   - `pg_graphql`
   - `supabase_vault`
3. Copiar a **Project Ref** do novo projeto.
4. Obter a **Database Password** do novo projeto.

### 2. Aplicar os Arquivos SQL
Abra o PowerShell na pasta `supabase_migration` e execute os comandos abaixo substituindo `[NOVA_REF]` e `[SENHA]`.

**Nota:** A ordem é importante!

```powershell
# 1. Aplicar a Estrutura (Schema)
psql -h db.[NOVA_REF].supabase.co -U postgres -f ./dumps/schema.sql

# 2. Aplicar os Usuários (Auth)
psql -h db.[NOVA_REF].supabase.co -U postgres -f ./dumps/auth.sql

# 3. Aplicar os Dados
psql -h db.[NOVA_REF].supabase.co -U postgres -f ./dumps/data.sql
```

## Dicas Importantes
- **Extensões:** Se o seu projeto antigo usava extensões específicas, ative-as no novo Dashboard antes de rodar o `schema.sql`.
- **Storage:** Lembre-se que este backup **não** inclui os arquivos físicos (imagens, PDFs) do Storage, apenas as tabelas do banco.
- **Variáveis de Ambiente:** Atualize seu arquivo `.env` com as novas chaves `SUPABASE_URL` e `SUPABASE_ANON_KEY`.
