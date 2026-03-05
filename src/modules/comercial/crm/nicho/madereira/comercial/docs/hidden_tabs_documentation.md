# Documentação: Abas e Rotas Ocultas no Módulo Comercial

Em 03/03/2026, conforme solicitação do usuário, as seguintes abas e rotas do módulo comercial foram ocultadas tanto na interface visual (abas) quanto no menu lateral e mapeamento de URLs.

## Itens Ocultados

1.  **Atendimento** (Atendimento Live)
2.  **Contatos** (Clientes/Leads)
3.  **Vendas (CRM)** (Vendas/Negócios)
4.  **Templates** (Templates de PDF)

## Arquivos Modificados e Procedimento de Reversão

### 1. `src/modules/comercial/crm/nicho/madereira/comercial/pages/Comercial.tsx`
Neste arquivo, foram comentados os mapeamentos de rotas e os componentes visuais das abas.
- **Para Reverter**: Procure pelos blocos comentados nos objetos `TAB_TO_ROUTE` e `ROUTE_TO_TAB` e remova os comentários. Na seção do JSX, descomente os componentes `<TabsTrigger>` e `<TabsContent>` correspondentes.

### 2. `src/modules/comercial/crm/nicho/madereira/comercial/config/menu.config.ts`
Neste arquivo, a propriedade `show` dos itens de menu foi alterada para `false`.
- **Para Reverter**: Altere o valor de `show` de volta para `true` nos seguintes IDs:
    - `comercial-crm`
    - `comercial-atendimento`
    - `comercial-vendas`

## Motivo da Alteração
Simplificação da interface de indicadores comerciais conforme pedido do usuário, deixando visíveis apenas "Indicadores" e "Orçamentos".

---
*Nota: Embora as rotas tenham sido removidas do mapeamento de abas, as definições de rota em `module.config.ts` permanecem intactas para evitar quebras no sistema de roteamento, mas o acesso via interface está bloqueado.*
