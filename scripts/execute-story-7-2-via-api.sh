#!/bin/bash

echo ""
echo "╔═════════════════════════════════════════════════════════════════╗"
echo "║     Story 7.2 - Execute via Backend API                        ║"
echo "╚═════════════════════════════════════════════════════════════════╝"
echo ""

# Configuration
BACKEND_PORT=${BACKEND_PORT:-3000}
API_URL="http://localhost:${BACKEND_PORT}/api/migrations/story-7-2"
MAX_RETRIES=30
RETRY_DELAY=1

echo "🚀 Backend URL: $API_URL"
echo "⏳ Aguardando servidor Backend..."
echo ""

# Check if backend is running
retry_count=0
while [ $retry_count -lt $MAX_RETRIES ]; do
  response=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:${BACKEND_PORT}/health 2>/dev/null)

  if [ "$response" = "200" ] || [ "$response" = "503" ]; then
    echo "✅ Backend está pronto!"
    break
  fi

  echo "  Tentativa $((retry_count + 1))/$MAX_RETRIES..."
  sleep $RETRY_DELAY
  retry_count=$((retry_count + 1))
done

if [ $retry_count -ge $MAX_RETRIES ]; then
  echo "❌ Backend não respondeu após $MAX_RETRIES tentativas"
  echo ""
  echo "🔧 Verifique se o backend está rodando:"
  echo "   cd backend && npm run start:dev"
  exit 1
fi

echo ""
echo "📤 Enviando requisição para executar Story 7.2..."
echo ""

# Execute migration
response=$(curl -s -X POST "$API_URL" \
  -H "Content-Type: application/json" \
  -d '{"confirmExecute": true}')

echo "$response" | jq '.' 2>/dev/null || echo "$response"

echo ""
echo "✅ Requisição concluída!"
echo ""
