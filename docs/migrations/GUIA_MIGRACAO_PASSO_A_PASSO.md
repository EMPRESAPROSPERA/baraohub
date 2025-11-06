# 📘 GUIA COMPLETO: MIGRAÇÃO DE DADOS PARA CORE_

**Data**: 26/10/2025  
**Versão**: 1.0  
**Tempo Estimado**: 2-3 horas

---

## 🎯 OBJETIVO

Migrar todos os dados do sistema atual (tabelas sem prefixo) para a nova estrutura (com prefixo `core_`), mantendo o sistema funcionando durante todo o processo, e depois transicionar completamente para a nova estrutura.

---

## 📋 PRÉ-REQUISITOS

Antes de começar, certifique-se de ter:

- ✅ Acesso admin ao Supabase Dashboard
- ✅ Backup completo do banco de dados
- ✅ Ambiente de teste disponível
- ✅ Tempo para executar e monitorar (2-3 horas)
- ✅ Conhecimento básico de SQL

---

## 🎬 PROCESSO COMPLETO

### FASE 1: ANÁLISE (15 minutos) 🔍

#### Passo 1.1: Executar Análise

1. Abra o **Supabase Dashboard**
2. Vá para **SQL Editor**
3. Copie e execute: `SCRIPT_1_ANALISE_BANCO_ATUAL.sql`
4. **Salve os resultados** em um arquivo txt

**O que você vai ver**:
- Lista de todas as tabelas atuais
- Estrutura da tabela `profiles`
- Contagem de registros em cada tabela
- Foreign keys existentes
- Usuários em `auth.users`

**Exemplo de Resultado**:
```
profiles          | 25 colunas | ~50 registros
settings          | 8 colunas  | ~10 registros
companies         | 16 colunas | ~3 registros
hub_companies     | 16 colunas | ~3 registros
...
```

#### Passo 1.2: Anotar Informações Importantes

Crie um arquivo `DADOS_ANTES_MIGRACAO.txt` com:
```
DATA: 26/10/2025
HORA: [hora atual]

CONTAGENS ANTES DA MIGRAÇÃO:
- profiles: [XX] registros
- settings: [XX] registros
- companies: [XX] registros
- auth.users: [XX] usuários

ESTRUTURA profiles:
[colar resultado da query de colunas]

ADMIN PRINCIPAL:
Email: [seu-email]
Role: [sua-role]
```

---

### FASE 2: INSTALAÇÃO DAS NOVAS TABELAS (30 minutos) 🔧

#### Passo 2.1: Acessar Instalador

1. Abra o navegador
2. Acesse: `http://localhost:5173/core/installation`
3. Você deve ver 3 cards de módulos

#### Passo 2.2: Instalar exec_sql (se necessário)

Se aparecer alerta sobre `exec_sql`:

1. Abra **Supabase SQL Editor**
2. Execute:

```sql
CREATE OR REPLACE FUNCTION exec_sql(sql text)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result json;
  result_data json;
BEGIN
  IF sql ILIKE 'SELECT%' THEN
    BEGIN
      EXECUTE format('SELECT json_agg(row_to_json(t)) FROM (%s) t', sql) INTO result_data;
      result := json_build_object('success', true, 'data', COALESCE(result_data, '[]'::json));
      RETURN result;
    EXCEPTION WHEN OTHERS THEN
      result := json_build_object('success', false, 'error', SQLERRM, 'detail', SQLSTATE);
      RETURN result;
    END;
  ELSE
    BEGIN
      EXECUTE sql;
      result := json_build_object('success', true, 'affected', 'DDL executado');
      RETURN result;
    EXCEPTION WHEN OTHERS THEN
      result := json_build_object('success', false, 'error', SQLERRM, 'detail', SQLSTATE);
      RETURN result;
    END;
  END IF;
END;
$$;

GRANT EXECUTE ON FUNCTION exec_sql(text) TO authenticated;
```

#### Passo 2.3: Instalar Sistema Base

1. Clique no card **"Sistema Base"** (Database icon)
2. Clique em **"Verificar Status"**
   - Deve mostrar que `core_profiles` e `core_settings` não existem
3. Clique em **"Iniciar Instalação Automática"**
4. Aguarde ~10 segundos
5. Deve mostrar: ✅ **INSTALADO**

**O que foi criado**:
- ✅ Tabela `core_profiles` (25 colunas)
- ✅ Tabela `core_settings` (8 colunas)
- ✅ ENUM `core_user_role`
- ✅ Função `core_update_updated_at_column()`
- ✅ Função `core_handle_new_user()`
- ✅ 5 Índices
- ✅ 3 Triggers

#### Passo 2.4: Instalar Controle de Acesso

1. Clique no card **"Controle de Acesso"** (Shield icon)
2. Clique em **"Verificar Status"**
3. Clique em **"Iniciar Instalação Automática"**
4. Aguarde ~10 segundos
5. Deve mostrar: ✅ **INSTALADO**

**O que foi criado**:
- ✅ 4 Tabelas de controle de acesso
- ✅ 3 Funções de permissão
- ✅ 16 Seeds (roles, levels, configurações, **Super Admin Gabriel Cazula**)

#### Passo 2.5: Instalar Multi-Tenancy (se tiver empresas)

Se você tem empresas/grupos no sistema:

1. Clique no card **"Multi-Tenancy"** (Building2 icon)
2. Clique em **"Verificar Status"**
3. Clique em **"Iniciar Instalação Automática"**
4. Aguarde ~15 segundos
5. Deve mostrar: ✅ **INSTALADO**

**O que foi criado**:
- ✅ 7 Tabelas hub
- ✅ 5 ENUMs hub
- ✅ 1 Função hub
- ✅ 13 Índices
- ✅ 7 Triggers
- ✅ 14 Políticas

#### Passo 2.6: Validar Instalação

No **Supabase SQL Editor**:

```sql
SELECT COUNT(*) FROM information_schema.tables 
WHERE table_schema = 'public' AND table_name LIKE 'core_%';
```

**Resultado Esperado**:
- Sistema Base + Controle de Acesso: **6 tabelas**
- Com Multi-Tenancy: **13 tabelas**

---

### FASE 3: MIGRAÇÃO DE DADOS (30 minutos) 📦

#### Passo 3.1: Executar Script de Migração

1. Abra **Supabase SQL Editor**
2. Cole e execute: **`SCRIPT_2_MIGRAR_DADOS_COMPLETO.sql`**
3. Observe os logs no console (NOTICE messages)

**Você vai ver**:
```
═══════════════════════════════════════════════════════
  MIGRANDO: profiles → core_profiles
═══════════════════════════════════════════════════════
  ✅ Migrados 50 registros de profiles

═══════════════════════════════════════════════════════
  MIGRANDO: settings → core_settings
═══════════════════════════════════════════════════════
  ✅ Migrados 10 registros de settings

[... mais tabelas ...]

═══════════════════════════════════════════════════════
           RESUMO DA MIGRAÇÃO
═══════════════════════════════════════════════════════
  📊 core_profiles:      50 registros
  📊 core_settings:      14 registros (seeds + seus dados)
  📊 core_hub_companies: 3 registros
  
  ✅ MIGRAÇÃO CONCLUÍDA!
```

#### Passo 3.2: Validar Migração

Execute: **`SCRIPT_3_VALIDAR_MIGRACAO.sql`**

**Verificações automáticas**:
- ✅ Contagens antigas vs novas
- ✅ Super Admin Gabriel Cazula criado
- ✅ Foreign keys válidas
- ✅ Empresas têm org_group válido

**Resultado Esperado**:
```
✅ profiles: 50 registros migrados
✅ settings: 14 registros migrados
✅ Super Admin Gabriel Cazula criado
✅ MIGRAÇÃO VALIDADA COM SUCESSO!
```

---

### FASE 4: TESTES (1-2 horas) ✅

#### Passo 4.1: Limpar Cache do Navegador

No console do navegador (F12):

```javascript
localStorage.clear();
sessionStorage.clear();
location.reload();
```

#### Passo 4.2: Testar Login com Super Admin

1. Acesse a tela de login
2. Use as credenciais:
   ```
   Email: gabriel@cazula.com.br
   Senha: sa-Cazula-90
   ```
3. Deve logar com sucesso ✅

#### Passo 4.3: Testar Funcionalidades Principais

**Checklist de Testes**:

- [ ] ✅ Login funciona
- [ ] ✅ Perfil do usuário carrega
- [ ] ✅ Menu lateral aparece corretamente
- [ ] ✅ Pode acessar Dashboard
- [ ] ✅ Pode acessar Configurações
- [ ] ✅ Pode ver lista de usuários (se tiver)
- [ ] ✅ Pode criar/editar dados
- [ ] ✅ Seletor de empresas funciona (se tiver)
- [ ] ✅ Permissões estão corretas
- [ ] ✅ Notificações funcionam

#### Passo 4.4: Verificar Console de Erros

- Abra DevTools (F12)
- Vá para aba **Console**
- **NÃO deve ter** erros 404 para tabelas `profiles` ou `settings`
- **NÃO deve ter** erros de "table not found"

---

### FASE 5: PERÍODO DE OBSERVAÇÃO (1-2 semanas) ⏱️

#### Durante Este Período:

**Faça**:
- ✅ Use o sistema normalmente
- ✅ Teste todas as funcionalidades principais
- ✅ Monitore logs de erro
- ✅ Teste com diferentes usuários/roles
- ✅ Teste operações de CRUD

**NÃO Faça**:
- ❌ NÃO remova as tabelas antigas ainda
- ❌ NÃO remova os backups
- ❌ NÃO use o sistema em produção sem testar

#### Checklist Semanal:

**Semana 1**:
- [ ] Segunda: Testar cadastros
- [ ] Quarta: Testar relatórios
- [ ] Sexta: Teste completo de ponta a ponta

**Semana 2**:
- [ ] Segunda: Validação final
- [ ] Quarta: Se tudo OK, preparar limpeza
- [ ] Sexta: Executar limpeza (SCRIPT_4)

---

### FASE 6: LIMPEZA FINAL (10 minutos) 🧹

⚠️ **EXECUTE APENAS APÓS** validação completa de 1-2 semanas!

#### Passo 6.1: Backup Final

Antes de remover, faça backup do banco inteiro:

1. **Supabase Dashboard** → **Database** → **Backups**
2. Clique em **"Create Manual Backup"**
3. Aguarde conclusão

#### Passo 6.2: Executar Limpeza

1. Abra **Supabase SQL Editor**
2. Cole e execute: **`SCRIPT_4_LIMPEZA_FINAL.sql`**
3. Observe os logs

**O que será removido**:
- ❌ Tabelas antigas (`profiles`, `settings`, `hub_*`, etc)
- ❌ Funções antigas (sem prefixo `core_`)
- ❌ ENUMs antigos (sem prefixo `core_`)
- ❌ Triggers antigos
- ❌ Políticas antigas

**O que será MANTIDO**:
- ✅ Tabelas core_* (novas)
- ✅ Backups (`backup_*_20251026`)
- ✅ Dados em auth.users

#### Passo 6.3: Validação Pós-Limpeza

```sql
-- Verificar que tabelas antigas NÃO existem mais
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public'
AND table_name IN ('profiles', 'settings', 'hub_companies')
ORDER BY table_name;
-- Deve retornar 0 linhas ✅

-- Verificar que tabelas novas EXISTEM
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public'
AND table_name LIKE 'core_%'
ORDER BY table_name;
-- Deve retornar 6-13 tabelas ✅
```

#### Passo 6.4: Teste Final Completo

1. Limpe cache do navegador
2. Faça login novamente
3. Teste TODAS as funcionalidades
4. **NÃO deve ter NENHUM erro**

---

## 🛡️ PLANO DE ROLLBACK

### Se Algo Der Errado ANTES da Limpeza:

**Você tem 3 opções**:

#### Opção 1: Voltar para Tabelas Antigas
```sql
-- O sistema já suporta as antigas
-- Basta não usar as core_* temporariamente
-- Código antigo ainda funciona
```

#### Opção 2: Remigrar
```sql
-- Limpar dados das core_*
TRUNCATE core_profiles CASCADE;
TRUNCATE core_settings CASCADE;

-- Executar SCRIPT_2 novamente
```

#### Opção 3: Remover Tudo e Recomeçar
```sql
-- Remover tabelas core_*
DROP SCHEMA public CASCADE;
CREATE SCHEMA public;

-- Reinstalar tudo do zero
```

---

### Se Der Problema APÓS a Limpeza:

#### Restaurar dos Backups

```sql
-- Recriar tabelas antigas a partir dos backups
CREATE TABLE profiles AS SELECT * FROM backup_profiles_20251026;
CREATE TABLE settings AS SELECT * FROM backup_settings_20251026;
-- ... outras tabelas

-- Recriar índices e foreign keys necessárias
```

---

## 📊 CHECKLIST COMPLETO

### ✅ Antes de Começar

- [ ] Backup do banco de dados feito
- [ ] SCRIPT_1_ANALISE executado e resultados salvos
- [ ] Ambiente de teste disponível (ou horário de baixo movimento)
- [ ] Equipe técnica disponível para suporte

### ✅ Instalação

- [ ] exec_sql criado (se necessário)
- [ ] Sistema Base instalado (✅ INSTALADO na UI)
- [ ] Controle de Acesso instalado (✅ INSTALADO na UI)
- [ ] Multi-Tenancy instalado (✅ INSTALADO na UI) - se necessário
- [ ] 6-13 tabelas core_* criadas no banco

### ✅ Migração

- [ ] SCRIPT_2_MIGRAR_DADOS executado
- [ ] Sem erros durante execução
- [ ] Logs mostram "✅ Migrados X registros"
- [ ] SCRIPT_3_VALIDAR_MIGRACAO executado
- [ ] Todas as validações passaram

### ✅ Testes

- [ ] Cache do navegador limpo
- [ ] Login com Super Admin funciona
- [ ] Login com usuários existentes funciona
- [ ] Perfis carregam corretamente
- [ ] Empresas aparecem (se houver)
- [ ] Permissões funcionam
- [ ] Pode criar/editar dados
- [ ] Sem erros 404 no console

### ✅ Observação (1-2 semanas)

- [ ] Semana 1: Uso normal, monitoramento
- [ ] Semana 2: Validação final
- [ ] Zero problemas reportados
- [ ] Sistema estável

### ✅ Limpeza Final

- [ ] Backup manual no Supabase criado
- [ ] SCRIPT_4_LIMPEZA executado
- [ ] Tabelas antigas removidas
- [ ] Teste final passou
- [ ] Sistema funcionando 100%

---

## 🎯 ORDEM DE EXECUÇÃO DOS SCRIPTS

```
1️⃣  SCRIPT_1_ANALISE_BANCO_ATUAL.sql
    └─ Analisa banco atual
    └─ Salva resultados
    └─ Tempo: ~2 min

2️⃣  Instalação via UI
    └─ /core/installation
    └─ Instalar Sistema Base
    └─ Instalar Controle de Acesso
    └─ Instalar Multi-Tenancy
    └─ Tempo: ~5 min

3️⃣  SCRIPT_2_MIGRAR_DADOS_COMPLETO.sql
    └─ Copia dados antigas → novas
    └─ Mostra logs de progresso
    └─ Tempo: ~5 min (depende do volume)

4️⃣  SCRIPT_3_VALIDAR_MIGRACAO.sql
    └─ Valida que tudo foi migrado
    └─ Compara contagens
    └─ Tempo: ~1 min

5️⃣  Testes e Observação
    └─ Usar sistema normalmente
    └─ Monitorar erros
    └─ Tempo: 1-2 semanas

6️⃣  SCRIPT_4_LIMPEZA_FINAL.sql
    └─ Remove tabelas antigas
    └─ Cria backups finais
    └─ Tempo: ~2 min
```

---

## 💡 DICAS IMPORTANTES

### Durante a Migração

1. **Não feche o navegador** enquanto instala
2. **Aguarde cada etapa finalizar** antes de passar para próxima
3. **Anote os logs** que aparecem no console
4. **Salve os resultados** das queries de validação

### Durante os Testes

1. **Teste com usuários reais** (diferentes roles)
2. **Teste operações CRUD** (criar, ler, atualizar, deletar)
3. **Teste seletor de empresas** (se houver)
4. **Monitore console** para erros

### Antes da Limpeza

1. **Confirme** que não há erros há pelo menos 1 semana
2. **Faça backup manual** no Supabase
3. **Execute em horário** de baixo movimento
4. **Tenha plano de rollback** pronto

---

## 📞 SUPORTE

### Se Encontrar Problemas

1. **NÃO entre em pânico** - os dados antigos ainda existem
2. **Anote o erro exato** (print ou copie mensagem)
3. **Verifique os logs** do Supabase
4. **Execute queries de diagnóstico**:

```sql
-- Contar dados em ambas as estruturas
SELECT 'profiles' as tabela, COUNT(*) FROM profiles;
SELECT 'core_profiles' as tabela, COUNT(*) FROM core_profiles;

-- Ver últimos 5 usuários em cada
SELECT * FROM profiles ORDER BY created_at DESC LIMIT 5;
SELECT * FROM core_profiles ORDER BY created_at DESC LIMIT 5;
```

---

## 🏆 RESULTADO FINAL ESPERADO

Após completar todo o processo:

### ✅ Banco de Dados

- ✅ 13 Tabelas `core_*` com todos os dados
- ✅ 0 Tabelas antigas (removidas)
- ✅ Backups seguros em `backup_*_20251026`
- ✅ 100% funcionando com nova estrutura

### ✅ Sistema

- ✅ Login funciona perfeitamente
- ✅ Todas as funcionalidades operacionais
- ✅ Zero erros no console
- ✅ Permissões corretas
- ✅ Multi-tenancy funcionando

### ✅ Segurança

- ✅ RLS habilitado em todas as tabelas
- ✅ Políticas de segurança ativas
- ✅ Super Admin com todas as permissões
- ✅ Auditoria funcionando

---

## 📝 ARQUIVOS DE REFERÊNCIA

1. ✅ `PLANO_MIGRACAO_DADOS.md` - Visão geral do plano
2. ✅ `SCRIPT_1_ANALISE_BANCO_ATUAL.sql` - Analisar banco atual
3. ✅ `SCRIPT_2_MIGRAR_DADOS_COMPLETO.sql` - Migrar dados
4. ✅ `SCRIPT_3_VALIDAR_MIGRACAO.sql` - Validar migração
5. ✅ `SCRIPT_4_LIMPEZA_FINAL.sql` - Remover antigas
6. ✅ `GUIA_MIGRACAO_PASSO_A_PASSO.md` (este arquivo)

---

## ⏱️ CRONOGRAMA SUGERIDO

### Dia 1 (Hoje)
- ✅ Executar SCRIPT_1 (análise)
- ✅ Instalar Core Database via UI
- ✅ Executar SCRIPT_2 (migração)
- ✅ Executar SCRIPT_3 (validação)
- ✅ Testes iniciais

### Dias 2-7 (Semana 1)
- ✅ Usar sistema normalmente
- ✅ Monitorar erros
- ✅ Validar funcionalidades

### Dias 8-14 (Semana 2)
- ✅ Continuar monitoramento
- ✅ Testes finais
- ✅ Preparar para limpeza

### Dia 15+
- ✅ Executar SCRIPT_4 (limpeza)
- ✅ Validação pós-limpeza
- ✅ Sistema 100% na nova estrutura

---

**🚀 Boa Sorte com a Migração!**

**Lembre-se**: Você tem backups e pode reverter se necessário. Vá com calma e valide cada etapa! ✨

---

**Criado em**: 26/10/2025  
**Versão**: 1.0 Final  
**Status**: ✅ Pronto para uso


**Data**: 26/10/2025  
**Versão**: 1.0  
**Tempo Estimado**: 2-3 horas

---

## 🎯 OBJETIVO

Migrar todos os dados do sistema atual (tabelas sem prefixo) para a nova estrutura (com prefixo `core_`), mantendo o sistema funcionando durante todo o processo, e depois transicionar completamente para a nova estrutura.

---

## 📋 PRÉ-REQUISITOS

Antes de começar, certifique-se de ter:

- ✅ Acesso admin ao Supabase Dashboard
- ✅ Backup completo do banco de dados
- ✅ Ambiente de teste disponível
- ✅ Tempo para executar e monitorar (2-3 horas)
- ✅ Conhecimento básico de SQL

---

## 🎬 PROCESSO COMPLETO

### FASE 1: ANÁLISE (15 minutos) 🔍

#### Passo 1.1: Executar Análise

1. Abra o **Supabase Dashboard**
2. Vá para **SQL Editor**
3. Copie e execute: `SCRIPT_1_ANALISE_BANCO_ATUAL.sql`
4. **Salve os resultados** em um arquivo txt

**O que você vai ver**:
- Lista de todas as tabelas atuais
- Estrutura da tabela `profiles`
- Contagem de registros em cada tabela
- Foreign keys existentes
- Usuários em `auth.users`

**Exemplo de Resultado**:
```
profiles          | 25 colunas | ~50 registros
settings          | 8 colunas  | ~10 registros
companies         | 16 colunas | ~3 registros
hub_companies     | 16 colunas | ~3 registros
...
```

#### Passo 1.2: Anotar Informações Importantes

Crie um arquivo `DADOS_ANTES_MIGRACAO.txt` com:
```
DATA: 26/10/2025
HORA: [hora atual]

CONTAGENS ANTES DA MIGRAÇÃO:
- profiles: [XX] registros
- settings: [XX] registros
- companies: [XX] registros
- auth.users: [XX] usuários

ESTRUTURA profiles:
[colar resultado da query de colunas]

ADMIN PRINCIPAL:
Email: [seu-email]
Role: [sua-role]
```

---

### FASE 2: INSTALAÇÃO DAS NOVAS TABELAS (30 minutos) 🔧

#### Passo 2.1: Acessar Instalador

1. Abra o navegador
2. Acesse: `http://localhost:5173/core/installation`
3. Você deve ver 3 cards de módulos

#### Passo 2.2: Instalar exec_sql (se necessário)

Se aparecer alerta sobre `exec_sql`:

1. Abra **Supabase SQL Editor**
2. Execute:

```sql
CREATE OR REPLACE FUNCTION exec_sql(sql text)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result json;
  result_data json;
BEGIN
  IF sql ILIKE 'SELECT%' THEN
    BEGIN
      EXECUTE format('SELECT json_agg(row_to_json(t)) FROM (%s) t', sql) INTO result_data;
      result := json_build_object('success', true, 'data', COALESCE(result_data, '[]'::json));
      RETURN result;
    EXCEPTION WHEN OTHERS THEN
      result := json_build_object('success', false, 'error', SQLERRM, 'detail', SQLSTATE);
      RETURN result;
    END;
  ELSE
    BEGIN
      EXECUTE sql;
      result := json_build_object('success', true, 'affected', 'DDL executado');
      RETURN result;
    EXCEPTION WHEN OTHERS THEN
      result := json_build_object('success', false, 'error', SQLERRM, 'detail', SQLSTATE);
      RETURN result;
    END;
  END IF;
END;
$$;

GRANT EXECUTE ON FUNCTION exec_sql(text) TO authenticated;
```

#### Passo 2.3: Instalar Sistema Base

1. Clique no card **"Sistema Base"** (Database icon)
2. Clique em **"Verificar Status"**
   - Deve mostrar que `core_profiles` e `core_settings` não existem
3. Clique em **"Iniciar Instalação Automática"**
4. Aguarde ~10 segundos
5. Deve mostrar: ✅ **INSTALADO**

**O que foi criado**:
- ✅ Tabela `core_profiles` (25 colunas)
- ✅ Tabela `core_settings` (8 colunas)
- ✅ ENUM `core_user_role`
- ✅ Função `core_update_updated_at_column()`
- ✅ Função `core_handle_new_user()`
- ✅ 5 Índices
- ✅ 3 Triggers

#### Passo 2.4: Instalar Controle de Acesso

1. Clique no card **"Controle de Acesso"** (Shield icon)
2. Clique em **"Verificar Status"**
3. Clique em **"Iniciar Instalação Automática"**
4. Aguarde ~10 segundos
5. Deve mostrar: ✅ **INSTALADO**

**O que foi criado**:
- ✅ 4 Tabelas de controle de acesso
- ✅ 3 Funções de permissão
- ✅ 16 Seeds (roles, levels, configurações, **Super Admin Gabriel Cazula**)

#### Passo 2.5: Instalar Multi-Tenancy (se tiver empresas)

Se você tem empresas/grupos no sistema:

1. Clique no card **"Multi-Tenancy"** (Building2 icon)
2. Clique em **"Verificar Status"**
3. Clique em **"Iniciar Instalação Automática"**
4. Aguarde ~15 segundos
5. Deve mostrar: ✅ **INSTALADO**

**O que foi criado**:
- ✅ 7 Tabelas hub
- ✅ 5 ENUMs hub
- ✅ 1 Função hub
- ✅ 13 Índices
- ✅ 7 Triggers
- ✅ 14 Políticas

#### Passo 2.6: Validar Instalação

No **Supabase SQL Editor**:

```sql
SELECT COUNT(*) FROM information_schema.tables 
WHERE table_schema = 'public' AND table_name LIKE 'core_%';
```

**Resultado Esperado**:
- Sistema Base + Controle de Acesso: **6 tabelas**
- Com Multi-Tenancy: **13 tabelas**

---

### FASE 3: MIGRAÇÃO DE DADOS (30 minutos) 📦

#### Passo 3.1: Executar Script de Migração

1. Abra **Supabase SQL Editor**
2. Cole e execute: **`SCRIPT_2_MIGRAR_DADOS_COMPLETO.sql`**
3. Observe os logs no console (NOTICE messages)

**Você vai ver**:
```
═══════════════════════════════════════════════════════
  MIGRANDO: profiles → core_profiles
═══════════════════════════════════════════════════════
  ✅ Migrados 50 registros de profiles

═══════════════════════════════════════════════════════
  MIGRANDO: settings → core_settings
═══════════════════════════════════════════════════════
  ✅ Migrados 10 registros de settings

[... mais tabelas ...]

═══════════════════════════════════════════════════════
           RESUMO DA MIGRAÇÃO
═══════════════════════════════════════════════════════
  📊 core_profiles:      50 registros
  📊 core_settings:      14 registros (seeds + seus dados)
  📊 core_hub_companies: 3 registros
  
  ✅ MIGRAÇÃO CONCLUÍDA!
```

#### Passo 3.2: Validar Migração

Execute: **`SCRIPT_3_VALIDAR_MIGRACAO.sql`**

**Verificações automáticas**:
- ✅ Contagens antigas vs novas
- ✅ Super Admin Gabriel Cazula criado
- ✅ Foreign keys válidas
- ✅ Empresas têm org_group válido

**Resultado Esperado**:
```
✅ profiles: 50 registros migrados
✅ settings: 14 registros migrados
✅ Super Admin Gabriel Cazula criado
✅ MIGRAÇÃO VALIDADA COM SUCESSO!
```

---

### FASE 4: TESTES (1-2 horas) ✅

#### Passo 4.1: Limpar Cache do Navegador

No console do navegador (F12):

```javascript
localStorage.clear();
sessionStorage.clear();
location.reload();
```

#### Passo 4.2: Testar Login com Super Admin

1. Acesse a tela de login
2. Use as credenciais:
   ```
   Email: gabriel@cazula.com.br
   Senha: sa-Cazula-90
   ```
3. Deve logar com sucesso ✅

#### Passo 4.3: Testar Funcionalidades Principais

**Checklist de Testes**:

- [ ] ✅ Login funciona
- [ ] ✅ Perfil do usuário carrega
- [ ] ✅ Menu lateral aparece corretamente
- [ ] ✅ Pode acessar Dashboard
- [ ] ✅ Pode acessar Configurações
- [ ] ✅ Pode ver lista de usuários (se tiver)
- [ ] ✅ Pode criar/editar dados
- [ ] ✅ Seletor de empresas funciona (se tiver)
- [ ] ✅ Permissões estão corretas
- [ ] ✅ Notificações funcionam

#### Passo 4.4: Verificar Console de Erros

- Abra DevTools (F12)
- Vá para aba **Console**
- **NÃO deve ter** erros 404 para tabelas `profiles` ou `settings`
- **NÃO deve ter** erros de "table not found"

---

### FASE 5: PERÍODO DE OBSERVAÇÃO (1-2 semanas) ⏱️

#### Durante Este Período:

**Faça**:
- ✅ Use o sistema normalmente
- ✅ Teste todas as funcionalidades principais
- ✅ Monitore logs de erro
- ✅ Teste com diferentes usuários/roles
- ✅ Teste operações de CRUD

**NÃO Faça**:
- ❌ NÃO remova as tabelas antigas ainda
- ❌ NÃO remova os backups
- ❌ NÃO use o sistema em produção sem testar

#### Checklist Semanal:

**Semana 1**:
- [ ] Segunda: Testar cadastros
- [ ] Quarta: Testar relatórios
- [ ] Sexta: Teste completo de ponta a ponta

**Semana 2**:
- [ ] Segunda: Validação final
- [ ] Quarta: Se tudo OK, preparar limpeza
- [ ] Sexta: Executar limpeza (SCRIPT_4)

---

### FASE 6: LIMPEZA FINAL (10 minutos) 🧹

⚠️ **EXECUTE APENAS APÓS** validação completa de 1-2 semanas!

#### Passo 6.1: Backup Final

Antes de remover, faça backup do banco inteiro:

1. **Supabase Dashboard** → **Database** → **Backups**
2. Clique em **"Create Manual Backup"**
3. Aguarde conclusão

#### Passo 6.2: Executar Limpeza

1. Abra **Supabase SQL Editor**
2. Cole e execute: **`SCRIPT_4_LIMPEZA_FINAL.sql`**
3. Observe os logs

**O que será removido**:
- ❌ Tabelas antigas (`profiles`, `settings`, `hub_*`, etc)
- ❌ Funções antigas (sem prefixo `core_`)
- ❌ ENUMs antigos (sem prefixo `core_`)
- ❌ Triggers antigos
- ❌ Políticas antigas

**O que será MANTIDO**:
- ✅ Tabelas core_* (novas)
- ✅ Backups (`backup_*_20251026`)
- ✅ Dados em auth.users

#### Passo 6.3: Validação Pós-Limpeza

```sql
-- Verificar que tabelas antigas NÃO existem mais
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public'
AND table_name IN ('profiles', 'settings', 'hub_companies')
ORDER BY table_name;
-- Deve retornar 0 linhas ✅

-- Verificar que tabelas novas EXISTEM
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public'
AND table_name LIKE 'core_%'
ORDER BY table_name;
-- Deve retornar 6-13 tabelas ✅
```

#### Passo 6.4: Teste Final Completo

1. Limpe cache do navegador
2. Faça login novamente
3. Teste TODAS as funcionalidades
4. **NÃO deve ter NENHUM erro**

---

## 🛡️ PLANO DE ROLLBACK

### Se Algo Der Errado ANTES da Limpeza:

**Você tem 3 opções**:

#### Opção 1: Voltar para Tabelas Antigas
```sql
-- O sistema já suporta as antigas
-- Basta não usar as core_* temporariamente
-- Código antigo ainda funciona
```

#### Opção 2: Remigrar
```sql
-- Limpar dados das core_*
TRUNCATE core_profiles CASCADE;
TRUNCATE core_settings CASCADE;

-- Executar SCRIPT_2 novamente
```

#### Opção 3: Remover Tudo e Recomeçar
```sql
-- Remover tabelas core_*
DROP SCHEMA public CASCADE;
CREATE SCHEMA public;

-- Reinstalar tudo do zero
```

---

### Se Der Problema APÓS a Limpeza:

#### Restaurar dos Backups

```sql
-- Recriar tabelas antigas a partir dos backups
CREATE TABLE profiles AS SELECT * FROM backup_profiles_20251026;
CREATE TABLE settings AS SELECT * FROM backup_settings_20251026;
-- ... outras tabelas

-- Recriar índices e foreign keys necessárias
```

---

## 📊 CHECKLIST COMPLETO

### ✅ Antes de Começar

- [ ] Backup do banco de dados feito
- [ ] SCRIPT_1_ANALISE executado e resultados salvos
- [ ] Ambiente de teste disponível (ou horário de baixo movimento)
- [ ] Equipe técnica disponível para suporte

### ✅ Instalação

- [ ] exec_sql criado (se necessário)
- [ ] Sistema Base instalado (✅ INSTALADO na UI)
- [ ] Controle de Acesso instalado (✅ INSTALADO na UI)
- [ ] Multi-Tenancy instalado (✅ INSTALADO na UI) - se necessário
- [ ] 6-13 tabelas core_* criadas no banco

### ✅ Migração

- [ ] SCRIPT_2_MIGRAR_DADOS executado
- [ ] Sem erros durante execução
- [ ] Logs mostram "✅ Migrados X registros"
- [ ] SCRIPT_3_VALIDAR_MIGRACAO executado
- [ ] Todas as validações passaram

### ✅ Testes

- [ ] Cache do navegador limpo
- [ ] Login com Super Admin funciona
- [ ] Login com usuários existentes funciona
- [ ] Perfis carregam corretamente
- [ ] Empresas aparecem (se houver)
- [ ] Permissões funcionam
- [ ] Pode criar/editar dados
- [ ] Sem erros 404 no console

### ✅ Observação (1-2 semanas)

- [ ] Semana 1: Uso normal, monitoramento
- [ ] Semana 2: Validação final
- [ ] Zero problemas reportados
- [ ] Sistema estável

### ✅ Limpeza Final

- [ ] Backup manual no Supabase criado
- [ ] SCRIPT_4_LIMPEZA executado
- [ ] Tabelas antigas removidas
- [ ] Teste final passou
- [ ] Sistema funcionando 100%

---

## 🎯 ORDEM DE EXECUÇÃO DOS SCRIPTS

```
1️⃣  SCRIPT_1_ANALISE_BANCO_ATUAL.sql
    └─ Analisa banco atual
    └─ Salva resultados
    └─ Tempo: ~2 min

2️⃣  Instalação via UI
    └─ /core/installation
    └─ Instalar Sistema Base
    └─ Instalar Controle de Acesso
    └─ Instalar Multi-Tenancy
    └─ Tempo: ~5 min

3️⃣  SCRIPT_2_MIGRAR_DADOS_COMPLETO.sql
    └─ Copia dados antigas → novas
    └─ Mostra logs de progresso
    └─ Tempo: ~5 min (depende do volume)

4️⃣  SCRIPT_3_VALIDAR_MIGRACAO.sql
    └─ Valida que tudo foi migrado
    └─ Compara contagens
    └─ Tempo: ~1 min

5️⃣  Testes e Observação
    └─ Usar sistema normalmente
    └─ Monitorar erros
    └─ Tempo: 1-2 semanas

6️⃣  SCRIPT_4_LIMPEZA_FINAL.sql
    └─ Remove tabelas antigas
    └─ Cria backups finais
    └─ Tempo: ~2 min
```

---

## 💡 DICAS IMPORTANTES

### Durante a Migração

1. **Não feche o navegador** enquanto instala
2. **Aguarde cada etapa finalizar** antes de passar para próxima
3. **Anote os logs** que aparecem no console
4. **Salve os resultados** das queries de validação

### Durante os Testes

1. **Teste com usuários reais** (diferentes roles)
2. **Teste operações CRUD** (criar, ler, atualizar, deletar)
3. **Teste seletor de empresas** (se houver)
4. **Monitore console** para erros

### Antes da Limpeza

1. **Confirme** que não há erros há pelo menos 1 semana
2. **Faça backup manual** no Supabase
3. **Execute em horário** de baixo movimento
4. **Tenha plano de rollback** pronto

---

## 📞 SUPORTE

### Se Encontrar Problemas

1. **NÃO entre em pânico** - os dados antigos ainda existem
2. **Anote o erro exato** (print ou copie mensagem)
3. **Verifique os logs** do Supabase
4. **Execute queries de diagnóstico**:

```sql
-- Contar dados em ambas as estruturas
SELECT 'profiles' as tabela, COUNT(*) FROM profiles;
SELECT 'core_profiles' as tabela, COUNT(*) FROM core_profiles;

-- Ver últimos 5 usuários em cada
SELECT * FROM profiles ORDER BY created_at DESC LIMIT 5;
SELECT * FROM core_profiles ORDER BY created_at DESC LIMIT 5;
```

---

## 🏆 RESULTADO FINAL ESPERADO

Após completar todo o processo:

### ✅ Banco de Dados

- ✅ 13 Tabelas `core_*` com todos os dados
- ✅ 0 Tabelas antigas (removidas)
- ✅ Backups seguros em `backup_*_20251026`
- ✅ 100% funcionando com nova estrutura

### ✅ Sistema

- ✅ Login funciona perfeitamente
- ✅ Todas as funcionalidades operacionais
- ✅ Zero erros no console
- ✅ Permissões corretas
- ✅ Multi-tenancy funcionando

### ✅ Segurança

- ✅ RLS habilitado em todas as tabelas
- ✅ Políticas de segurança ativas
- ✅ Super Admin com todas as permissões
- ✅ Auditoria funcionando

---

## 📝 ARQUIVOS DE REFERÊNCIA

1. ✅ `PLANO_MIGRACAO_DADOS.md` - Visão geral do plano
2. ✅ `SCRIPT_1_ANALISE_BANCO_ATUAL.sql` - Analisar banco atual
3. ✅ `SCRIPT_2_MIGRAR_DADOS_COMPLETO.sql` - Migrar dados
4. ✅ `SCRIPT_3_VALIDAR_MIGRACAO.sql` - Validar migração
5. ✅ `SCRIPT_4_LIMPEZA_FINAL.sql` - Remover antigas
6. ✅ `GUIA_MIGRACAO_PASSO_A_PASSO.md` (este arquivo)

---

## ⏱️ CRONOGRAMA SUGERIDO

### Dia 1 (Hoje)
- ✅ Executar SCRIPT_1 (análise)
- ✅ Instalar Core Database via UI
- ✅ Executar SCRIPT_2 (migração)
- ✅ Executar SCRIPT_3 (validação)
- ✅ Testes iniciais

### Dias 2-7 (Semana 1)
- ✅ Usar sistema normalmente
- ✅ Monitorar erros
- ✅ Validar funcionalidades

### Dias 8-14 (Semana 2)
- ✅ Continuar monitoramento
- ✅ Testes finais
- ✅ Preparar para limpeza

### Dia 15+
- ✅ Executar SCRIPT_4 (limpeza)
- ✅ Validação pós-limpeza
- ✅ Sistema 100% na nova estrutura

---

**🚀 Boa Sorte com a Migração!**

**Lembre-se**: Você tem backups e pode reverter se necessário. Vá com calma e valide cada etapa! ✨

---

**Criado em**: 26/10/2025  
**Versão**: 1.0 Final  
**Status**: ✅ Pronto para uso



































