# 🚀 GUIA RÁPIDO - Gestão de Empresas

## 📍 Como Acessar

```
/configuracoes/empresas
```

---

## 🎯 FUNCIONALIDADES PRINCIPAIS

### 1️⃣ **CRIAR NOVO GRUPO ECONÔMICO**

```
1. Clique em "Novo Grupo" (canto superior direito)
2. Preencha:
   - Nome do Grupo: "Grupo Barão Hub"
   - Razão Social: "Barão Holdings Ltda"
   - Código: "BARAO" (automático uppercase)
   - Fuso Horário: "São Paulo (BRT)"
3. Clique "Criar Grupo"
4. ✅ Nova tab aparece automaticamente!
```

---

### 2️⃣ **EDITAR GRUPO ECONÔMICO**

```
1. No card "Grupo Econômico", clique no ícone ✏️
2. Altere o nome ou outros campos
3. Clique "Salvar"
4. ✅ Atualização instantânea!
```

---

### 3️⃣ **CRIAR NOVA EMPRESA**

```
1. Certifique-se de estar no grupo correto (veja as tabs)
2. Clique em "Nova Empresa"
3. Preencha:
   - Nome Fantasia: "Barão Móveis"
   - Razão Social: "Barão Móveis e Decorações Ltda"
   - Código: "MOVEIS"
   - Tipo: MOVEIS
4. Clique "Criar Empresa"
5. ✅ Empresa aparece na lista!
```

---

### 4️⃣ **EDITAR EMPRESA**

```
1. No card da empresa, clique no ícone ✏️
2. Altere qualquer campo
3. Altere o Status se necessário (Ativo/Inativo)
4. Clique "Salvar"
5. ✅ Atualização imediata!
```

---

### 5️⃣ **DELETAR EMPRESA**

```
1. No card da empresa, clique no ícone 🗑️ (vermelho)
2. Confirme no dialog que aparece
3. ⚠️ ATENÇÃO: Todas as unidades serão deletadas também!
4. Clique "Deletar"
5. ✅ Empresa removida!
```

---

### 6️⃣ **CRIAR UNIDADE DE NEGÓCIO**

```
1. No card da empresa, clique "+ Unidade"
2. Preencha:
   - Nome: "Filial Centro"
   - Código: "CENTRO"
3. Clique "Criar Unidade"
4. ✅ Unidade aparece abaixo da empresa!
```

---

### 7️⃣ **EDITAR UNIDADE**

```
1. Passe o mouse sobre a unidade
2. Botões ✏️ e 🗑️ aparecem
3. Clique em ✏️
4. Altere nome, código ou status
5. Clique "Salvar"
6. ✅ Atualização imediata!
```

---

### 8️⃣ **DELETAR UNIDADE**

```
1. Passe o mouse sobre a unidade
2. Clique no ícone 🗑️ (vermelho)
3. Confirme no dialog
4. Clique "Deletar"
5. ✅ Unidade removida!
```

---

### 9️⃣ **TROCAR ENTRE GRUPOS** (se houver múltiplos)

```
┌─────────────────────────────────────────┐
│  [Grupo A] [Grupo B] [Grupo C]          │  <-- Clique na tab
└─────────────────────────────────────────┘

Ao clicar:
- Empresas mudam
- Unidades mudam
- Estatísticas atualizam
```

---

### 🔟 **ALTERAR STATUS (Ativo/Inativo)**

```
EMPRESA:
1. Editar empresa
2. Campo "Status" → selecione "Inativo"
3. Salvar

UNIDADE:
1. Editar unidade (hover + ✏️)
2. Campo "Status" → selecione "Inativo"
3. Salvar

💡 Status "Inativo" NÃO deleta dados, apenas marca como desativado
```

---

## ⚠️ AVISOS IMPORTANTES

### 🔴 **Delete é PERMANENTE**
- Não há "lixeira" ou "desfazer"
- Sempre confirme antes de deletar

### 🔶 **Delete de Empresa = Delete de Unidades**
- Ao deletar empresa, TODAS as unidades são removidas
- Use "Status Inativo" se quiser apenas desativar

### 🔵 **Códigos são Únicos**
- Não pode ter 2 empresas com o mesmo código
- Sistema converte para UPPERCASE automaticamente

### 🟢 **Campos Obrigatórios (*)**
- Marcados com asterisco
- Não pode salvar sem preencher

---

## 🎨 DICAS DE UX

### ✨ **Hover Effects**
- Passe o mouse sobre as unidades para ver botões de ação
- Botões aparecem/desaparecem suavemente

### 🎯 **Toasts**
- ✅ Verde = Sucesso
- ❌ Vermelho = Erro
- Aparecem no canto da tela

### 📋 **Tabs**
- Só aparecem quando há 2+ grupos
- Clique para trocar instantaneamente

---

## 🆘 PROBLEMAS COMUNS

### ❓ **"Botão Nova Empresa está desabilitado"**
**Solução:** Você precisa ter pelo menos 1 grupo criado

### ❓ **"Não vejo os botões de editar/deletar na unidade"**
**Solução:** Passe o mouse (hover) sobre a unidade

### ❓ **"Erro ao salvar: código já existe"**
**Solução:** Escolha um código diferente (deve ser único)

### ❓ **"Como desfazer um delete?"**
**Solução:** Não é possível. Delete é permanente. Use status "Inativo" ao invés

### ❓ **"Não vejo as tabs de grupos"**
**Solução:** Tabs só aparecem quando há 2+ grupos. Com 1 grupo, não precisa tabs

---

## 📊 EXEMPLO DE USO COMPLETO

### Cenário: Configurar estrutura da empresa

```
1. CRIAR GRUPO
   Nome: "Grupo Barão"
   Código: "BARAO"

2. CRIAR EMPRESA 1
   Nome: "Barão Móveis"
   Tipo: MOVEIS

3. CRIAR UNIDADES DA EMPRESA 1
   - Filial Centro (CENTRO)
   - Loja Shopping (SHOP01)
   - Depósito Sul (DEPO_SUL)

4. CRIAR EMPRESA 2
   Nome: "Barão Máquinas"
   Tipo: MAQUINAS

5. CRIAR UNIDADES DA EMPRESA 2
   - Unidade Industrial (IND01)

RESULTADO:
Grupo Barão
├── Barão Móveis
│   ├── Filial Centro
│   ├── Loja Shopping
│   └── Depósito Sul
└── Barão Máquinas
    └── Unidade Industrial
```

---

## 🎯 ATALHOS E BOAS PRÁTICAS

### ✅ **DO's (Faça)**
- Use códigos descritivos (MOVEIS, CENTRO, etc)
- Preencha Razão Social completa
- Use Status Inativo ao invés de deletar
- Confirme dados antes de salvar

### ❌ **DON'Ts (Não Faça)**
- Não delete sem ter certeza
- Não use códigos genéricos (A, B, C)
- Não deixe campos obrigatórios vazios
- Não use caracteres especiais em códigos

---

## 📞 AJUDA

Se encontrar problemas:
1. Verifique o **console do navegador** (F12)
2. Veja os **toasts de erro** (mensagens na tela)
3. Confirme que as **migrations foram rodadas**
4. Verifique se o **Supabase está conectado**

---

## 🎉 PRONTO!

Agora você sabe usar **100%** do sistema de Gestão de Empresas!

**Bom uso!** 🚀

---

**Última atualização:** 27/10/2025  
**Versão:** 2.0 - CRUD Completo

