// @ts-nocheck
export { ModuleCanvas } from './ModuleCanvas';
export { DiviDocumentRenderer } from './ElementRenderer';
export * from './renderers';

// Stubs for divi.moduleLibrary
export const registerModule = (name: string, config: unknown) => {
    console.log(`divi.moduleLibrary.registerModule: ${name}`);
};

export const registerModuleLibraryStore = () => {
     console.log('divi.moduleLibrary.registerModuleLibraryStore');
};
