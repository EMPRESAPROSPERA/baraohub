

# Corrigir Tela Branca do Preview — Cache Vite Corrompido

## Problema Real
O arquivo `node_modules/.vite/deps/react-dom_client.js` **não existe** no sandbox. O log do dev server confirma:
```
Pre-transform error: Failed to load url /node_modules/.vite/deps/react-dom_client.js
```

Sem esse arquivo, o React não carrega. Nenhum componente renderiza. Tela branca.

**Isso não é um bug de código** — o `Catalogo.tsx` já foi corrigido (effectiveCompanyId declarado antes do hook). O problema é 100% ambiental: cache de dependências do Vite está quebrado.

## Correção (1 passo)

1. **Forçar regeneração do cache Vite** — remover a pasta `.vite/deps` e reiniciar o dev server. Isso faz o Vite pré-compilar todas as dependências novamente, incluindo `react-dom_client.js`.

```bash
rm -rf /dev-server/node_modules/.vite
# O dev server será reiniciado automaticamente e recriará o cache
```

## Resultado Esperado
- Preview carrega normalmente (sem tela branca)
- Página inicial (`/`) mostra o seletor de empresa (Madeiras/Móveis)
- Após login e navegação para `/produtos/catalogo/produtos`, o menu ⋮ exibe os 3 templates

## Arquivos Alterados
Nenhum arquivo de código será alterado. Apenas limpeza do cache de build no ambiente.

