# Manual Operacional — Barão dos Móveis Rústicos

**Versão 2 — Pós-validação e congelamento do fluxo (26/04/2026)**

---

## A. Apresentação

O sistema do **Barão dos Móveis** está liberado para operação assistida. O fluxo da Ordem de Serviço (OS) foi validado em produção real e congelado: da aprovação do orçamento até a criação automática da entrega na Logística, todas as etapas funcionam de ponta a ponta sem necessidade de intervenção manual fora do checklist de qualidade.

Este manual é o guia oficial para o operador. Siga os passos exatamente como descritos para garantir que nenhuma peça saia da fábrica sem conferência e que nenhuma entrega seja cadastrada com dados divergentes.

---

## B. Fluxo completo da OS

```
Orçamento aprovado
        ↓
   OS criada
        ↓
    Produção
        ↓
Aguardando Qualidade
        ↓
 Realizar Qualidade
        ↓
Aprovar e Finalizar
        ↓
     Logística (entrega criada automaticamente)
```

Cada etapa é obrigatória. Não pule, não antecipe, não finalize fora do fluxo.

---

## C. Passo a passo do operador

1. **Acessar Produção** — entre no módulo Produção do Barão dos Móveis.
2. **Localizar a OS** — encontre a Ordem de Serviço que deseja acompanhar.
3. **Acompanhar o status** — observe o status atual da OS na listagem.
4. **Quando estiver em "Aguardando Qualidade"** — clique no botão **Realizar Qualidade**.
5. **Preencher o checklist** — responda todos os itens do checklist de qualidade.
6. **Aprovar e Finalizar** — clique no botão **Aprovar e Finalizar** dentro do checklist.
7. **Conferir a entrega na Logística** — abra o módulo Logística e confirme que a entrega apareceu com status `pending`.

---

## D. Como imprimir a OS / PDF

Ao imprimir a OS, o PDF exibe os seguintes campos (validados):

- Cliente
- Telefone
- Endereço
- Vendedor
- Condição de pagamento
- Item principal
- Previsão de entrega
- Status

Se algum desses campos estiver vazio na impressão, verifique o orçamento de origem antes de prosseguir com a produção.

---

## E. Como consultar a entrega na Logística

Após o **Aprovar e Finalizar**, a entrega é criada automaticamente e aparece no módulo Logística com:

- **Status:** `pending`
- **Cliente**
- **Endereço**
- **Vínculo com o pedido comercial**
- **Observação contendo o ID da OS** (ex.: `OP-2026-0001`)

A logística trabalha a entrega a partir daí. O operador de produção não precisa cadastrar nada manualmente.

---

## F. Status da OS

Os status que a OS pode assumir durante o ciclo de vida:

| Status | Significado |
|---|---|
| `aguardando` | OS recém-criada, aguardando início |
| `pending` | Em fila de produção |
| `produzindo` | Em fabricação |
| `quality_check` / **Aguardando Qualidade** | Pronta para o checklist de qualidade |
| `finalizado` | Qualidade aprovada, OS encerrada, entrega gerada |
| `cancelada` | OS cancelada |

---

## G. Regras importantes

1. **Não criar entrega manualmente** antes de aprovar a qualidade.
2. **Não finalizar a OS fora do fluxo de qualidade.**
3. Sempre usar **Realizar Qualidade** quando a OS estiver em **Aguardando Qualidade**.
4. A entrega **nasce automaticamente** após Aprovar e Finalizar.
5. Se a entrega já existir, o sistema **não duplica**.
6. Se a OS não tiver pedido comercial vinculado, o sistema **bloqueia** a liberação para logística.
7. O fluxo da **Barão das Madeiras é separado** e não deve ser confundido com o da Barão dos Móveis.

---

## H. Checklist diário de operação

- [ ] Orçamento aprovado
- [ ] OS criada
- [ ] Produção acompanhada
- [ ] OS em Aguardando Qualidade
- [ ] Cliquei em Realizar Qualidade
- [ ] Checklist preenchido
- [ ] Cliquei em Aprovar e Finalizar
- [ ] Entrega apareceu na Logística
- [ ] OS/PDF conferida

---

## I. Perguntas frequentes (FAQ)

**1. Preciso criar entrega manualmente?**
Não. A entrega é criada automaticamente após **Aprovar e Finalizar**.

**2. Onde aprovo a qualidade?**
No botão **Realizar Qualidade**, que aparece quando a OS está em **Aguardando Qualidade**.

**3. Por que não vejo o botão Realizar Qualidade?**
Porque ele só aparece quando a OS está no status **Aguardando Qualidade**. Em qualquer outro status, o botão fica oculto.

**4. O que acontece depois de Aprovar e Finalizar?**
A OS é finalizada, os itens passam a "concluído", o controle de qualidade é registrado e a entrega é criada automaticamente na Logística (status `pending`).

**5. A entrega pode duplicar?**
Não. O sistema verifica se já existe entrega vinculada ao pedido comercial antes de criar.

**6. Onde vejo vendedor e condição de pagamento?**
Na impressão da **OS/PDF**, junto com cliente, telefone, endereço, item principal, previsão de entrega e status.

---

## J. Status de congelamento

Fluxo **validado em produção assistida** e **congelado em 26/04/2026**. O sistema está liberado para uso operacional imediato. Quaisquer ajustes futuros devem passar por avaliação técnica antes de qualquer alteração no banco, código ou interface.
