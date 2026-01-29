import { useDiviStore } from './document-store';

/**
 * Persistence Store
 * Handles saving and loading of Divi layouts
 */
export const persistenceStore = {
  /**
   * Save the current layout to local storage
   */
  saveLayout: (key: string = 'divi-layout-default') => {
    const state = useDiviStore.getState();
    const data = {
      elements: state.elements,
      rootIds: state.rootIds,
    };
    localStorage.setItem(key, JSON.stringify(data));
    console.log(`[Persistence] Layout saved to ${key}`);
    return true;
  },

  /**
   * Load a layout from local storage
   */
  loadLayout: (key: string = 'divi-layout-default') => {
    const raw = localStorage.getItem(key);
    if (!raw) {
      console.warn(`[Persistence] No layout found for key: ${key}`);
      return false;
    }

    try {
      const data = JSON.parse(raw);
      if (data.elements && data.rootIds) {
        useDiviStore.getState().loadDocument(data.elements, data.rootIds);
        console.log(`[Persistence] Layout loaded from ${key}`);
        return true;
      }
    } catch (e) {
      console.error(`[Persistence] Failed to parse layout data for ${key}`, e);
    }
    return false;
  },

  /**
   * Clear persistent storage
   */
  clearStorage: (key: string = 'divi-layout-default') => {
    localStorage.removeItem(key);
    console.log(`[Persistence] Storage cleared for ${key}`);
  }
};
