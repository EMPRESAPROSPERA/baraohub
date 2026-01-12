import { useDiviStore } from '../../data-store/src/document-store';

/**
 * app-ui Actions
 * Stubs mirroring divi.appUi functions
 */

export const dispatchPageCreation = () => {
    console.log('divi.appUi.dispatchPageCreation');
};

export const savePage = () => {
    console.log('divi.appUi.savePage');
    // In future: useDiviStore.getState().save();
};

export const savePageAsDraft = () => {
    console.log('divi.appUi.savePageAsDraft');
};

export const exitVisualBuilder = () => {
    console.log('divi.appUi.exitVisualBuilder');
    window.location.href = window.location.href.replace('&et_fb=1', '');
};

export const toggleWireframeView = () => {
    console.log('divi.appUi.toggleWireframeView');
    // useDiviStore.getState().toggleWireframe();
};

export const onZoomIn = () => {
    console.log('divi.appUi.onZoomIn');
};

export const onZoomOut = () => {
    console.log('divi.appUi.onZoomOut');
};

export const togglePageSettingsModal = () => {
    console.log('divi.appUi.togglePageSettingsModal');
};

export const registerAppUiStore = () => {
     console.log('divi.appUi.registerAppUiStore');
};

// ... add others from dump as needed
