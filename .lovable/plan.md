## Diagnóstico confirmado

O projeto está publicado e público, mas o pacote servido em produção continua antigo.

```text
Publicação: publicada
Visibilidade: public
Domínio customizado: https://app.grupoobarao.com.br
Lovable URL: https://baron-uni-nexus.lovable.app -> redireciona para o domínio customizado
```

### Produção ainda está stale

```text
HTML em produção referencia:
assets/index-DG4orkuv.js

Headers do HTML:
Last-Modified: Tue, 17 Mar 2026 13:16:09 GMT
ETag: "69b95419-87c"
```

```text
Bundles antigos ainda servidos:
index-DG4orkuv.js
Catalogo-DckkUkIr.js

Last-Modified de ambos:
Tue, 17 Mar 2026 13:16:09 GMT
```

### Build local atual está diferente

```text
Local dist/index.html referencia:
assets/index-DBPCAuQG.js

Local dist contém:
Catalogo-Cl9hkJIb.js
index-DBPCAuQG.js
```

Conclusão: o problema não é que o domínio esteja privado ou inacessível. O problema é que a versão publicada no hosting continua apontando para o snapshot antigo de 17/03/2026. Como o botão aparece como já atualizado e não permite clicar, o Lovable provavelmente não está detectando uma mudança de frontend publicável desde o último snapshot conhecido, ou o pacote de build não foi reempacotado para publicação apesar do `dist` local estar correto.

## Plano de correção cirúrgica P0

Objetivo: forçar uma mudança mínima e rastreável no pacote frontend para que o Lovable reconheça uma nova versão publicável e publique novos hashes.

### 1. Criar um marcador mínimo de build no HTML

Editar apenas `index.html` para adicionar uma meta tag de auditoria, por exemplo:

```html
<meta name="barao-build-audit" content="p0-publish-repack-2026-04-26" />
```

Por que isso é seguro:
- Não altera lógica de negócio.
- Não altera rotas.
- Não altera Supabase, autenticação ou módulos.
- Garante uma mudança real no HTML de entrada do build.
- Ajuda a verificar em produção se o HTML novo foi publicado.

### 2. Rodar novo build de produção

Executar:

```bash
bun run build
```

Critérios:
- Se aparecer erro novo de import/build, parar e reportar o erro exato antes de corrigir.
- Se passar, confirmar geração de `dist`.

### 3. Auditar hashes locais gerados

Verificar em `dist/index.html`:

```text
assets/index-*.js
```

E em `dist/assets`:

```text
Catalogo-*.js
```

Comparar contra os hashes antigos de produção:

```text
index-DG4orkuv.js
Catalogo-DckkUkIr.js
```

### 4. Verificar que o build local contém a correção de catálogo

Auditar os bundles locais para confirmar:

```text
[P0 FIX] presente no bundle local quando aplicável
nexus-api não aparece como caminho ativo de produtos/catálogo
```

Observação: comentários podem ser removidos pela minificação esbuild; a verificação principal será ausência do caminho antigo ativo e presença dos novos chunks/hash.

### 5. Orientar republish e fazer auditoria final do domínio

Depois do build passar:

1. Abrir Publish.
2. Se o botão Update voltar a ficar disponível, clicar Update.
3. Se continuar bloqueado como “já atualizado”, registrar que o problema está no mecanismo de publicação/snapshot do Lovable, não no build do app.
4. Após qualquer tentativa de publicação, auditar novamente:

```bash
curl -I https://app.grupoobarao.com.br/
curl https://app.grupoobarao.com.br/ | buscar index-*.js
curl -I https://app.grupoobarao.com.br/assets/index-NOVO.js
```

Sucesso esperado:

```text
Produção deixa de servir index-DG4orkuv.js
Produção deixa de servir Catalogo-DckkUkIr.js
HTML contém barao-build-audit
Last-Modified deixa de ser 17/03/2026
```

## Escopo bloqueado

Não será feito:
- Refatoração.
- Mudança de lógica de negócio.
- Mudança de API/Supabase.
- Mudança de módulos.
- Mudança de domínio/DNS.
- Correções adicionais fora do necessário para destravar o pacote publicado.

## Entregável após aprovação

- Antes/depois do arquivo alterado.
- Resultado do `bun run build`.
- Novos hashes locais de `index` e `Catalogo`.
- Confirmação se apareceu erro novo.
- Confirmação se o pacote ficou liberado para nova tentativa de Publish/Update.
- Auditoria do domínio após você tentar publicar novamente.