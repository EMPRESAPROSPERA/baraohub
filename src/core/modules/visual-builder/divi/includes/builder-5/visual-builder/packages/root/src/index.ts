// @ts-nocheck
// Components
export { RootContainer } from './components/RootContainer';

// Stubs for other root exports found in dump
export const Root = () => {
    console.warn("divi.root.Root is not strictly implemented yet, using RootContainer");
    return null; 
};

export const useRootEffects = () => {
    console.log("divi.root.useRootEffects");
};
