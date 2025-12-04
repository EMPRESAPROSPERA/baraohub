import fs from 'fs';
import { fileURLToPath } from 'url';

const FILE_PATH = 'C:/Users/Gabriel Cazula/.gemini/antigravity/brain/11251710-ac34-456b-92f0-3cbb79750656/task.md';

export function patchTaskMd() {
  let content = fs.readFileSync(FILE_PATH, 'utf8');
  
  // Mark Phase 2 tasks as complete
  content = content.replace(/- \[ \] Create type definitions \(`BusinessType`, `FeatureFlag`\)/g, '- [x] Create type definitions (`BusinessType`, `FeatureFlag`)');
  content = content.replace(/- \[ \] Create `flags\.config\.ts`/g, '- [x] Create `flags.config.ts`');
  content = content.replace(/- \[ \] Implement `FeatureFlagService`/g, '- [x] Implement `FeatureFlagService`');
  content = content.replace(/- \[ \] Create hooks \(`useFeatureFlag`, `useBusinessType`\)/g, '- [x] Create hooks (`useFeatureFlag`, `useBusinessType`)');
  content = content.replace(/- \[ \] Implement `BusinessTypeSelector` UI/g, '- [x] Implement `BusinessTypeSelector` UI');
  content = content.replace(/- \[ \] Integrate selector into Settings page/g, '- [x] Integrate selector into Settings page');
  content = content.replace(/- \[ \] Add `featureFlag` prop to Lumber module configs/g, '- [x] Add `featureFlag` prop to Lumber module configs');
  content = content.replace(/- \[ \] \*\*VALIDATION:\*\* Verify module toggling/g, '- [x] **VALIDATION:** Verify module toggling');
  
  // Add Phase 3 section if not exists
  if (!content.includes('Phase 3: Module Loader')) {
    const phase3Content = `\n## 🔌 Phase 3: Module Loader & Sidebar Integration
- [x] Update \`ModuleConfig\` type with \`featureFlag\` property <!-- id: 37 -->
- [x] Modify \`ModuleLoader\` to filter modules by feature flags <!-- id: 38 -->
- [x] Update \`useModules\` hook to be reactive to business type changes <!-- id: 39 -->
- [x] Update \`useModuleMenu\` hook to be reactive to business type changes <!-- id: 40 -->
- [x] **VALIDATION:** TSC validation passed <!-- id: 41 -->
- [ ] **VALIDATION:** Build and test feature flag toggling <!-- id: 42 -->
`;
    
    // Insert after Phase 2
    content = content.replace(/(## 🚩 Phase 2:.*?\n(?:- \[.\].*\n)+)/, `$1${phase3Content}`);
  }
  
  fs.writeFileSync(FILE_PATH, content);
  console.log('✅ task.md updated successfully');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  patchTaskMd();
}
