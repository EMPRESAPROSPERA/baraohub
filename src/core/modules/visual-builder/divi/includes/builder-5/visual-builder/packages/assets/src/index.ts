/**
 * Divi Assets Package
 * 
 * Centralized static assets, styles, and mock data.
 */

// Styles are typically imported directly via CSS imports in components,
// but we can expose paths or helper functions if needed.

export const ASSET_PATHS = {
    css: './css/divi-fidelity.css',
    editorStyle: './css/editor-style.css'
};

// Mock Data
import diviSettings from './mock-data/divi-settings.json';

export const mocks = {
    diviSettings
};
