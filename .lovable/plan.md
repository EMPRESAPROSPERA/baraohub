
Objetivo: corrigir definitivamente o erro do PagBank PDF sem alterar a lógica de parsing nem a UI do Financeiro.

Diagnóstico confirmado:
- O erro atual não é mais `getDocument`; essa parte já foi contornada.
- O problema agora está no bootstrap do worker do PDF.js:
  `Setting up fake worker failed: Cannot read properties of undefined (reading 'WorkerMessageHandler')`
- O arquivo `public/pdf.worker.min.js` existe e contém `WorkerMessageHandler`, então o defeito mais provável não é “arquivo ausente”.
- A causa mais consistente com o código atual é a estratégia de carregamento do worker por caminho hardcoded (`/pdf.worker.min.js`). No Vite, para esse pacote AMD/UMD (`pdfjs-dist@3.11.174`), o caminho público pode não ser tratado da forma esperada pelo runtime do PDF.js, fazendo-o cair no fake worker e falhar.
- Também encontrei um ponto importante de inconsistência no projeto: o `package.json` declara `pdfjs-dist: 3.11.174`, mas o `package-lock.json` contém `5.4.530`. Isso aumenta o risco de comportamento inconsistente entre bundle, tipos e worker.

Plano de correção:
1. Ajustar `src/modules/financeiro/contas/utils/pagbankParser.ts`
   - Remover a dependência do caminho literal `/pdf.worker.min.js`.
   - Importar a URL do worker pelo Vite, usando o asset emitido pelo bundler a partir de `pdfjs-dist/build/pdf.worker.min.js?url`.
   - Configurar `GlobalWorkerOptions.workerSrc` com essa URL resolvida pelo bundler.
   - Manter intactos:
     - `resolvePdfjsModule()`
     - `getDocument(...)`
     - toda a lógica de extração e parsing do PagBank.

2. Opcionalmente alinhar o `PDFTemplateDesigner.tsx`
   - Ele ainda aponta para `/pdf.worker.min.mjs`, que segue uma estratégia diferente.
   - Não vou mexer nele por padrão para respeitar seu escopo, mas posso aplicar o mesmo padrão depois se você quiser unificar o carregamento do worker nos pontos que usam PDF.js.

3. Verificar consistência de dependência
   - Conferir e, se necessário, normalizar a referência de `pdfjs-dist` para evitar divergência entre `package.json` e lockfile.
   - Isso é importante para impedir novos erros de versão API/worker no futuro, mas vou manter a mudança cirúrgica e restrita ao necessário para o PagBank.

Arquivos afetados:
- `src/modules/financeiro/contas/utils/pagbankParser.ts`
- possivelmente lockfile, apenas se necessário para estabilizar a mesma versão já pretendida no projeto

Validação planejada:
1. Abrir `/financeiro`.
2. Reimportar o mesmo PDF do PagBank.
3. Confirmar que desaparece o erro de fake worker.
4. Confirmar que o toast mostra as vendas identificadas.
5. Confirmar que preview e colunas `Bruto / Líquido / Desconto` continuam corretos.
6. Confirmar no console que não há novo erro de versão entre API e worker.

Escopo preservado:
- Sem refatoração global.
- Sem mudanças visuais.
- Sem tocar em conciliação, dashboard ou regras do parser além do carregamento do PDF.js.
- Sem impacto em Madeiras/Móveis e sem alterar a lógica de cores do projeto.

Risco:
- Baixo a moderado.
- A correção é cirúrgica e foca no ponto real de falha: resolução do worker no Vite.
