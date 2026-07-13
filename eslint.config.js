import js from "@eslint/js";
import globals from "globals";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { 
    ignores: [
      "dist", 
      "packages/*/dist", 
      "node_modules",
      ".aios-core/**",
      ".aiox-core/**",
      "_excluded_atendimento/**",
      "docs/**/*.js",
      "scripts/debug/**",
      "src/core/hooks/useCompanyScope.integration.test.ts",
      "src/core/hooks/useCompanyScopeCache.test.ts",
      "src/core/hooks/useImpersonation.test.ts",
      "n8n_*.js",
      "*.timestamp-*.mjs",
      "*.log",
      "*.txt"
    ] 
  },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    plugins: {
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      "react-refresh/only-export-components": ["warn", { allowConstantExport: true }],
      
      // Type Safety
      // Baseline legado: manter a dívida visível sem bloquear correções isoladas.
      // Arquivos novos devem ser validados também com lint direcionado no gate da story.
      "@typescript-eslint/no-explicit-any": ["warn", {
        "ignoreRestArgs": true,
        "fixToUnknown": true 
      }],
      "@typescript-eslint/no-unused-vars": ["warn", {
        "argsIgnorePattern": "^_",
        "varsIgnorePattern": "^_" 
      }],
      "@typescript-eslint/ban-ts-comment": "warn",
      "@typescript-eslint/no-empty-object-type": "warn",
      "@typescript-eslint/no-require-imports": "warn",
      "@typescript-eslint/no-unnecessary-type-constraint": "warn",
      "@typescript-eslint/no-unused-expressions": "warn",
      "@typescript-eslint/prefer-as-const": "warn",
      
      // Code Quality  
      "no-console": ["warn", { allow: ["warn", "error"] }],
      "prefer-const": "warn",
      "no-var": "error",
      "no-case-declarations": "warn",
      "no-control-regex": "warn",
      "no-duplicate-imports": "warn",
      "no-empty": "warn",
      "no-irregular-whitespace": "warn",
      "no-shadow-restricted-names": "warn",
      "no-useless-escape": "warn",
      
      // React Best Practices
      "react-hooks/exhaustive-deps": "warn",
      
      // Import Organization
      "sort-imports": ["warn", {
        "ignoreCase": false,
        "ignoreDeclarationSort": true,
        "ignoreMemberSort": false,
        "memberSyntaxSortOrder": ["none", "all", "multiple", "single"],
        "allowSeparatedGroups": true
      }],
    },
  },
  {
    // Baseline explícita de violações históricas de hooks. A regra permanece como
    // error para todo arquivo novo ou não listado neste inventário.
    files: [
      "src/core/modules/document-editor/components/layout/WoodPropertiesModal.tsx",
      "src/core/modules/document-editor/components/properties/WoodCompanyHeaderProperties.tsx",
      "src/core/modules/document-editor/components/properties/WoodCustomerInfoProperties.tsx",
      "src/core/modules/settings-system/components/GenericSettingsPage.tsx",
      "src/core/modules/visual-builder/components/GenericModuleRenderer.tsx",
      "src/core/modules/visual-builder/components/modules/QueryLoopModule.tsx",
      "src/core/ui/components/modals/UnifiedClientDetailsModal/UnifiedClientDetailsModal.tsx",
      "src/modules/comercial/_base/hooks/useSequences.ts",
      "src/modules/comercial/home/components/SequenceSettingsCard.tsx",
      "src/modules/comercial/indicacoes/_base/hooks/useImportedLeadsToNegocios.ts",
      "src/modules/comercial/pos-venda/nicho/madereira/hooks/useImportedLeadsToNegocios.ts",
      "src/modules/comercial/vendas/nicho/madereira/components/DefaultDatesSettingsCard.tsx",
      "src/modules/comercial/vendas/nicho/madereira/components/WebhookSettingsCard.tsx",
      "src/modules/financeiro/contas/comum/hooks/useImportedLeadsToNegocios.ts",
      "src/modules/financeiro/contas/hooks/useImportedLeadsToNegocios.ts",
      "src/modules/gestao/direcionamento/nicho/madereira/hooks/useImportedLeadsToNegocios.ts",
      "src/modules/gestao/direcionamento/nicho/madereira/planejamento/hooks/useImportedLeadsToNegocios.ts",
      "src/modules/gestao/indicadores/nicho/madereira/hooks/useImportedLeadsToNegocios.ts",
      "src/modules/gestao/parceiros/nicho/madereira/hooks/useImportedLeadsToNegocios.ts",
      "src/modules/marketing/nicho/madereira/hooks/useImportedLeadsToNegocios.ts",
      "src/modules/operacional/catalogo/nicho/madereira/components/CatalogSettingsTab.tsx",
      "src/modules/operacional/producao/nicho/madereira/pages/Producao.tsx",
      "src/modules/plataforma/atendimento/_base/components/layout/AtendimentoLiveLayout/components/AssignmentControls/AssignmentControls.tsx",
      "src/modules/plataforma/atendimento/_base/whatsapp-live/hooks/useImportedLeadsToNegocios.ts",
      "src/modules/plataforma/configuracoes/_base/pages/ThemeCustomizer.tsx",
      "src/modules/plataforma/home/_base/hooks/useImportedLeadsToNegocios.ts",
    ],
    rules: {
      "react-hooks/rules-of-hooks": "warn",
    },
  },
);
