# Estratégia de Backup e Recuperação

## Visão Geral
Este documento descreve a estratégia de backup automático para o Barão Hub, utilizando a infraestructure do Supabase Cloud (Lovable Cloud).

## Configuração de Backup Automático

### Supabase Cloud Backup

O Supabase oferece backups automáticos diários do banco de dados PostgreSQL:

**Retenção Recomendada:**
- **Backups Diários**: 7 dias de retenção
- **Backups Semanais**: 4 semanas de retenção
- **Backups Mensais**: 3 meses de retenção

### Configurando Backups no Supabase

1. Acesse o painel do Supabase: [https://supabase.com/dashboard](https://supabase.com/dashboard)
2. Selecione o projeto do Barão Hub
3. Navegue para **Settings** → **Database** → **Backups**
4. Verifique que os backups automáticos estão ativados
5. Configure o schedule de backup:
   - Frequência: Diária (recomendado às 3h AM horário local)
   - Retenção: Conforme política acima

### Backup Incremental

O Supabase implementa backups incrementais automaticamente:
- Primeiro backup é completo (full)
- Backups subsequentes capturam apenas mudanças (delta)
- Otimiza espaço de armazenamento e tempo de backup

## Procedimentos de Restauração

### Teste de Restauração (Obrigatório Trimestral)

**Objetivo:** Garantir que os backups estão funcionais e podem ser restaurados com sucesso.

**Procedimento:**

1. **Preparação:**
   - Agende o teste para período de baixa atividade
   - Notifique a equipe técnica com 48h de antecedência
   - Documente a data do último teste de restauração

2. **Ambiente de Staging:**
   - Crie um projeto temporário no Supabase para teste
   - Não utilize o ambiente de produção

3. **Executar Restauração:**
   ```bash
   # Acesse o painel do Supabase
   # Settings → Database → Backups
   # Selecione um backup recente (máximo 7 dias)
   # Clique em "Restore" e selecione o projeto de staging
   ```

4. **Validação:**
   - Conecte-se ao banco restaurado
   - Execute queries de validação:
     ```sql
     -- Verificar tabelas principais
     SELECT COUNT(*) FROM mod_comercial_orcamentos_propostas;
     SELECT COUNT(*) FROM core_profiles;
     SELECT COUNT(*) FROM mod_financeiro_lancamentos_caixa;
     
     -- Verificar integridade de dados
     SELECT * FROM mod_comercial_orcamentos_propostas 
     ORDER BY created_at DESC LIMIT 10;
     ```
   - Confirme que os dados estão íntegros e atualizados

5. **Documentação:**
   - Registre o resultado do teste (sucesso/falha)
   - Anote o tempo de restauração
   - Identifique quaisquer problemas encontrados

6. **Limpeza:**
   - Delete o projeto de staging após validação
   - Atualize este documento com a data do teste

### Recuperação de Desastre (Production)

**Em caso de perda crítica de dados em produção:**

1. **Avaliação Imediata:**
   - Identifique o escopo da perda de dados
   - Determine o último ponto de backup viável
   - Estime o impacto nos usuários e operações

2. **Comunicação:**
   - Notifique imediatamente todos os stakeholders
   - Comunique tempo estimado de recuperação (ETA)
   - Ative modo de manutenção no sistema

3. **Execução da Restauração:**
   - Acesse Supabase Dashboard
   - Settings → Database → Backups
   - Selecione o backup mais recente antes do incidente
   - Execute restore no projeto de produção
   - **ATENÇÃO:** Esta operação sobrescreverá dados atuais

4. **Validação Pós-Restauração:**
   - Execute checklist de validação (similar ao teste)
   - Confirme integridade dos dados críticos
   - Teste funcionalidades principais do sistema

5. **Reativação:**
   - Desative modo de manutenção
   - Monitore sistema por 2 horas após reativação
   - Comunique restauração bem-sucedida aos usuários

## Backup Geográfico (Disaster Recovery)

### Configuração Recomendada

O Supabase oferece redundância geográfica automaticamente:
- **Primary Region:** South America (São Paulo)
- **Backup Region:** Automático (gerenciado pelo Supabase)
- **Replicação:** Assíncrona cross-region

**Para garantir DR completo:**
1. Configure Point-in-Time Recovery (PITR) no plano Pro ou superior
2. PITR permite restauração para qualquer ponto específico no tempo
3. Janela de recuperação: até 7 dias no passado

### Alertas de Falha de Backup

**Configurando Alertas:**

1. Acesse Supabase Dashboard → Settings → Alerts
2. Configure notificações para:
   - Falha de backup automático
   - Espaço de armazenamento > 80%
   - Tempo de backup > 30 minutos
3. Adicione emails de contato técnico:
   - admin@grupobarao.com.br
   - ti@grupobarao.com.br

**Resposta a Alertas:**
- **Falha de Backup:** Investigar causa imediatamente, executar backup manual se necessário
- **Armazenamento Alto:** Revisar política de retenção, purgar backups antigos se apropriado
- **Backup Lento:** Verificar volume de transações, considerar otimização de índices

## Responsabilidades

| Responsável | Atividade | Frequência |
|-------------|-----------|------------|
| Administrador de Sistema | Verificar alertas de backup | Diária |
| Equipe Técnica | Teste de restauração | Trimestral |
| Gerente de TI | Revisão da estratégia de backup | Semestral |
| Suporte Lovable/Supabase | Manutenção de infraestrutura | Contínua |

## Contato em Emergência

**Suporte Lovable:**
- Email: support@lovable.dev
- Discord: https://discord.gg/lovable

**Suporte Supabase:**
- Support Portal: https://supabase.com/support
- Documentação: https://supabase.com/docs/guides/platform/backups

## Histórico de Testes

| Data | Resultado | Tempo de Restauração | Observações | Responsável |
|------|-----------|----------------------|-------------|-------------|
| - | - | - | Primeiro teste pendente | - |

---

**Última Atualização:** 2025-01-19  
**Próxima Revisão:** 2025-07-19
