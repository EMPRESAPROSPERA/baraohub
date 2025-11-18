# 🔧 Scripts do Projeto Baron Hub

> Scripts organizados por tipo e função

**Última Atualização**: 06/11/2025

---

## 📂 Estrutura

```
scripts/
├── sql/           ← Scripts SQL (migrations, diagnósticos)
├── powershell/    ← Scripts PowerShell (automação)
└── debug/         ← Scripts JavaScript (testes e debug)
```

---

## 🗄️ SQL (`sql/`)

Scripts SQL para:
- Migrações de dados
- Diagnósticos de banco
- Correções de schema
- Validações

**Uso**:
```bash
# Executar no Supabase SQL Editor
# Ou via CLI: supabase db execute < script.sql
```

---

## 💻 PowerShell (`powershell/`)

Scripts de automação:
- Atualizações de MCP
- Auditorias automatizadas
- Limpeza e restart
- Testes

**Uso**:
```powershell
.\scripts\powershell\nome-do-script.ps1
```

---

## 🐛 Debug (`debug/`)

Scripts JavaScript para:
- Testes no console do navegador
- Validações de frontend
- Limpeza de cache
- Migrações de dados

**Uso**:
```javascript
// Copiar e colar no console do navegador
// Ou executar via Node.js
node scripts/debug/nome-do-script.js
```

---

## ⚠️ Avisos

- **Sempre faça backup** antes de executar scripts SQL
- **Teste em ambiente de desenvolvimento** primeiro
- **Leia os comentários** dentro dos scripts
- **Verifique permissões** antes de executar

---

## 📊 Estatísticas

- **SQL**: ~15 scripts
- **PowerShell**: ~9 scripts
- **Debug**: ~12 scripts

**Total**: ~36 scripts organizados

---

**Mantenedor**: Baron Hub Team  
**Data**: 06/11/2025





