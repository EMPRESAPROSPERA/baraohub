# Guia de Documentação de Banco de Dados

## Quando Criar a Pasta `database/`

Crie a pasta `database/` no seu módulo quando:

✅ Seu módulo **cria** uma ou mais tabelas no banco  
✅ Seu módulo **depende** de tabelas específicas  
✅ Seu módulo **usa** queries complexas ou específicas  
✅ Seu módulo precisa ser **portável** para outros projetos

❌ NÃO crie se o módulo é apenas UI sem persistência

---

## Estrutura Mínima (OBRIGATÓRIA)

```
seu-modulo/
└── database/
    ├── README.md       ← Sempre necessário
    ├── schema.sql      ← Sempre necessário
    └── tables.md       ← Sempre necessário
```

## Estrutura Completa (RECOMENDADA)

```
seu-modulo/
└── database/
    ├── README.md          ← Visão geral
    ├── schema.sql         ← Script de criação
    ├── tables.md          ← Documentação de tabelas
    ├── relations.md       ← Diagramas ER
    ├── triggers.sql       ← Triggers e functions
    ├── rls-policies.sql   ← Row Level Security
    └── seed.sql           ← Dados iniciais
```

---

## Passo a Passo

### 1. Criar Diretório

```bash
mkdir -p src/modules/seu-modulo/database
```

### 2. Copiar Templates

Use os arquivos `.example` como base:

```bash
cp src/modules/__template__/database/*.example seu-modulo/database/
```

### 3. Preencher README.md

- Liste todas as tabelas que cria
- Liste todas as tabelas que usa (de outros módulos)
- Declare dependências explicitamente
- Forneça ordem de instalação

### 4. Escrever schema.sql

- Defina todas as tabelas
- Crie índices para performance
- Adicione comentários
- Use `IF NOT EXISTS`

### 5. Documentar em tables.md

Para cada tabela:

- Nome e descrição
- Lista completa de campos
- Relacionamentos (FKs)
- Índices
- Uso no código

### 6. Criar Diagrama ER (se tem FKs)

Use Mermaid para criar diagrama visual das relações.

### 7. Adicionar Triggers (se necessário)

Documente triggers em `triggers.sql`.

### 8. Adicionar RLS Policies

Proteja os dados com Row Level Security.

### 9. Adicionar Dados Iniciais (se necessário)

Se o módulo precisa de dados padrão, inclua em `seed.sql`.

---

## Exemplos Reais

Veja implementações reais em:

- `src/core/database/` - Referência do core
- `src/modules/comercial/crm/database/` - Exemplo de CRM
- `src/modules/comercial/atendimento/database/` - Exemplo de Atendimento

---

## Validação

Use o checklist em `src/core/database/GUIDELINES.md` para validar que sua documentação está completa.

---

## Dúvidas?

Consulte:

- `src/core/database/GUIDELINES.md` - Diretrizes completas
- `src/modules/__template__/database/` - Templates
- `docs/database/README.md` - Índice master de BD
