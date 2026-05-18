Para remover as 8 etapas obrigatórias na criação da Ordem de Serviço (OS) e permitir apenas etapas personalizadas, realizaremos as seguintes alterações no banco de dados:

### 1. Alteração na Função do Banco de Dados
Modificaremos a função `public.generate_production_order_v2_from_quote` para:
- Remover o bloco de código que insere as 8 etapas pré-definidas (`INSERT INTO mod_production.order_steps ...`).
- Ajustar as validações de integridade que exigem que o número de etapas seja exatamente `itens * 8`. Agora a OS poderá ser criada com 0 etapas iniciais.

### 2. Fluxo de Trabalho
- Ao gerar uma OS, ela virá apenas com os produtos.
- O usuário utilizará a funcionalidade "Adicionar etapa" já existente na interface para incluir as etapas específicas de cada item.

### Detalhes Técnicos (SQL)
```sql
CREATE OR REPLACE FUNCTION public.generate_production_order_v2_from_quote(p_quote_id uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'mod_production', 'mod_crm'
AS $function$
-- ... (preservando lógica inicial)
BEGIN
  -- ...
  IF v_order_id IS NOT NULL THEN
    -- Validação alterada: removemos a exigência de (steps = items * 8)
    IF v_order_items <> v_quote_items THEN
      RAISE EXCEPTION 'OS % incompleta...';
    END IF;
    -- ...
  END IF;

  -- ... (criação da OS)

  FOR v_item IN SELECT ... LOOP
    -- ... (insere item)
    
    -- BLOCO REMOVIDO: Inserção automática de 8 etapas
  END LOOP;

  -- Validação final: removemos a checagem de v_order_steps
  -- ...
END;
$function$;
```

**Impacto:** 
- Apenas na Barão dos Móveis (devido ao tenant guard da função).
- Flexibilidade total para o gestor de produção definir o roteiro de cada peça.

Deseja que eu execute esta migration agora?