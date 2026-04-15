

# Plano: Remover Precificacao de Ambas as Empresas

## Analise de Impacto

Investiguei todas as referencias a Precificacao no sistema. Pontos de conexao encontrados:

| Local | Tipo | Risco |
|-------|------|-------|
| `routes.ts` - ROUTES.PRECIFICACAO e Pages.Precificacao | Rota + lazy import | Nenhum (remover) |
| `AppShell.tsx` - Route /precificacao | Rota ativa | Nenhum (remover) |
| `moduleRegistry.ts` - registro de 2 modulos | Metadata | Nenhum (comentar) |
| `Home.tsx` - card Precificacao Madeiras (linhas 279-298) | Card no dashboard | Nenhum (comentar) |
| `Home.tsx` - card Precificacao Moveis (ja comentado) | -- | Ja inativo |
| `QuotationModule.tsx` - import usePricingCalculation | Dependencia de codigo | **CUIDADO** |

### Ponto critico: QuotationModule.tsx

O `QuotationModule.tsx` (modulo de orcamentos do Madeiras, **em producao**) importa `usePricingCalculation` da pasta precificacao. **NAO podemos deletar os arquivos do modulo** — apenas remover rotas, cards e registro. Os arquivos de hooks/componentes devem permanecer no codebase para nao quebrar o QuotationModule.

## Acoes

### 1. `src/app/routes.ts`
- Remover `PRECIFICACAO: '/precificacao'` do objeto ROUTES
- Remover `Precificacao` do objeto Pages

### 2. `src/app/AppShell.tsx`
- Remover o bloco `<Route path={ROUTES.PRECIFICACAO}>` (linhas 227-233)

### 3. `src/moduleRegistry.ts`
- Comentar imports e registros dos 2 modulos precificacao (linhas 26-27 e 87-91)

### 4. `src/modules/plataforma/home/_base/pages/Home.tsx`
- Comentar o card de Precificacao Madeiras (linhas 279-298)

### 5. NÃO deletar arquivos
- Os arquivos em `src/modules/financeiro/precificacao/` permanecem intactos
- O hook `usePricingCalculation` continua disponivel para o QuotationModule
- Nenhum modulo e deletado (conforme regra do projeto)

## Resultado
- Precificacao invisivel para usuarios de ambas empresas
- Nenhuma rota acessivel por URL direta
- Nenhum card no dashboard
- Zero impacto no QuotationModule (Madeiras em producao)
- Zero impacto no restante do sistema

