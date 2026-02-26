#!/bin/bash

echo "🚀 Iniciando próxima sessão de desenvolvimento..."
echo ""

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    echo "❌ Erro: Execute este script a partir da raiz do projeto"
    exit 1
fi

echo "📋 Checklist de Verificação:"
echo ""

# 1. Git status
echo "1️⃣ Verificando status do Git..."
echo "Branch: $(git branch --show-current)"
echo "Commits à espera: $(git log --oneline origin/main..HEAD | wc -l)"
echo "Arquivos modificados: $(git status --porcelain | wc -l)"
echo ""

# 2. Backend build
echo "2️⃣ Verificando build do backend..."
cd backend
if npm run build > /dev/null 2>&1; then
    echo "✅ Backend compila sem erros"
else
    echo "❌ Erro no build do backend!"
    exit 1
fi
echo ""

# 3. Backend structure
echo "3️⃣ Verificando estrutura de módulos..."
echo "Modules encontrados:"
ls -d src/*/  | sed 's|src/||g' | sed 's|/||g' | sort | sed 's/^/   ✓ /'
echo ""

# 4. Summary
echo "📊 Resumo:"
echo "   Total de commits pendentes: $(cd .. && git log --oneline origin/main..HEAD | wc -l)"
echo "   Status do working tree: $([ -z "$(git status --porcelain)" ] && echo '✅ Limpo' || echo '⚠️ Modificado')"
echo "   Build: ✅ OK"
echo ""

echo "🎯 Próximos passos recomendados:"
echo "   1. npm run test:e2e        # Rodar testes E2E"
echo "   2. npm run typecheck       # Verificar tipos TypeScript"
echo "   3. npm run lint            # Rodar linter"
echo ""

echo "📚 Documentação:"
echo "   - CONTINUATION.md          # Guia detalhado para próxima etapa"
echo "   - MEMORY.md                # Histórico completo do projeto"
echo "   - supabase/functions/_deprecated/README.md  # Status das funções deprecadas"
echo ""

echo "✅ Verificações concluídas! Pronto para continuar."
echo ""

cd ..
