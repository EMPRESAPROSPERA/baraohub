
## Contexto confirmado

O arquivo `src/modules/gestao/rh/nicho/madereira/pages/RH.tsx` (nome de pasta legado) já é **multi-empresa** via `useCompanyScope()`: filtra `mod_rh_funcionarios` por `hub_company_id` e tem seletor de empresa para admins. Madeireira e Móveis veem seus próprios dados na mesma tela. Não vamos duplicar página.

Dois ajustes cirúrgicos:

## 1. Expor o botão "Reenviar Convite"

O componente `CredentialsMonitorPanel.tsx` já existe, recebe `companyId`, lista os e-mails enviados e chama `resend-employee-credentials` (edge function já corrigida e usando Resend). Ele só não está montado em `RH.tsx`.

- Importar `CredentialsMonitorPanel` em `RH.tsx`.
- Adicionar uma **nova aba "Credenciais"** no `TabsList` (passando de `grid-cols-8` para `grid-cols-9`).
- Adicionar o `<TabsContent value="credentials">` renderizando `<CredentialsMonitorPanel companyId={companyScope.data.companyId} />` (com guard para `companyId` ausente, igual aos demais).
- Como o painel filtra por `hub_company_id`, ele automaticamente mostra só os funcionários da empresa ativa no seletor — funciona para Móveis e Madeireira sem código condicional.

## 2. Cor por empresa (verde Madeireira / azul Móveis)

`useCompanyScope` já expõe `companyCode`. Vamos derivar:

```ts
const isMoveis = companyScope.companyCode?.toUpperCase().includes('MOVEIS')
              || companyScope.companyCode?.toUpperCase().includes('MOV');
const accent = isMoveis
  ? 'from-blue-500 to-blue-600'      // Móveis
  : 'from-green-500 to-emerald-600'; // Madeireira
```

Aplicar **apenas** em elementos de acento visual de identidade da página RH:
- Ícone do header (`div` na linha 379 que hoje é `from-indigo-500 to-blue-500`) → usar `accent`.
- Badge sutil ao lado do título mostrando "Madeireira" (verde) ou "Móveis" (azul) usando classes condicionais.

Sem tocar em tokens globais do design system, sem mudar `index.css`, sem afetar outras telas, sem alterar Madeireira de forma separada — é a mesma classe condicional dentro do arquivo compartilhado.

## Fora de escopo

- Nenhuma alteração em edge functions, SQL, RLS, views, `mod_rh.employees`, ou outros módulos.
- Nenhuma duplicação de página/rota (nada de `/rh-moveis`).
- Nenhum mexer em `RHAlt.tsx` ou `CredentialsMonitorPanel.tsx` (já estão prontos).
- Nenhum mexer em Madeireira de forma destrutiva — a cor verde fica como default, então a Madeireira muda do indigo/blue atual para verde (alinhado à regra global de cores do projeto). Se preferir manter o gradient atual da Madeireira intocado, me avise.

## Arquivos alterados

- `src/modules/gestao/rh/nicho/madereira/pages/RH.tsx` (1 import + cálculo `isMoveis`/`accent` + 1 aba nova + classe condicional no ícone do header + badge da empresa).

## Validação

1. Build limpo.
2. Admin entra no `/rh`, troca empresa para "Móveis" → header fica azul, aba "Credenciais" lista funcionários do Móveis, botão **Reenviar Convite** dispara `resend-employee-credentials` (já via Resend pós-fix anterior).
3. Troca para "Madeireira" → header fica verde, aba lista funcionários da Madeireira, reenvio funciona igual.
4. Não-admins veem apenas a empresa deles, com a cor correspondente.
