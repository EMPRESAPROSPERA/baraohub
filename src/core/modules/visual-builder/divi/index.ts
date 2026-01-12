/**
 * Divi Visual Builder
 * 
 * Consolidated Divi module system for building pages visually.
 * Includes UI components, module renderers, store, and types.
 * 
 * @module divi
 */

// Main Entry
export { DiviBuilderRoot } from './DiviBuilderRoot';

// Packages - Re-exporting from their specific indices to maintain modularity
// Packages - Re-exporting from their specific indices to maintain modularity
import * as AppUi from './includes/builder-5/visual-builder/packages/app-ui/src';
import * as Root from './includes/builder-5/visual-builder/packages/root/src';
import * as Core from './includes/builder-5/visual-builder/packages/core/src';
import * as Assets from './includes/builder-5/visual-builder/packages/assets/src'; // NEW: Added Assets
import * as FieldLibrary from './includes/builder-5/visual-builder/packages/field-library/src';
import * as ModuleLibrary from './includes/builder-5/visual-builder/packages/module-library/src';
import * as Draggable from './includes/builder-5/visual-builder/packages/draggable/src';
import * as Support from './includes/builder-5/visual-builder/packages/support/src';
import * as Data from './includes/builder-5/visual-builder/packages/data/src';

// Expose packages globally similarly to window.divi
export const divi = {
    appUi: AppUi,
    root: Root,
    core: Core,
    assets: Assets, // NEW
    fieldLibrary: FieldLibrary,
    moduleLibrary: ModuleLibrary,
    draggable: Draggable,
    data: Data,
    support: Support
};

// Also export flattened for convenience if needed by legacy code
export { RootContainer } from './includes/builder-5/visual-builder/packages/root/src';
export { ModuleCanvas } from './includes/builder-5/visual-builder/packages/module-library/src';
export { PageBar, BuilderBar, Sidebar, SettingsPanel } from './includes/builder-5/visual-builder/packages/app-ui/src';
export { DragRoot, SortableItem, SortableZone } from './includes/builder-5/visual-builder/packages/draggable/src';
