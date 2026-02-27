import { LibraryItem, LibraryItemContent } from '../../types/divi-types';

/**
 * REVERSE ENGINEERED: Library Payload Construction
 * Source: bundle.modals.ccc2294e.js (bulkCloudSave)
 * 
 * Recreates the exact object structure used by Divi 5 when saving an item to the library (Local or Cloud).
 */
export const createLibraryPayload = (
    title: string,
    shortcodeData: string, // The raw [et_pb_section]... string
    type: 'layout' | 'section' | 'row' | 'module',
    options: {
        width?: string; // "fullwidth" or ""
        presets?: Record<string, unknown>;
        globalColors?: Record<string, unknown>;
        images?: Record<string, unknown>;
        categories?: number[];
        tags?: number[];
        thumbnailId?: number | string;
        isCloudFavorite?: boolean;
    } = {}
): LibraryItem => {

    // 1. Construct the Internal Content Payload (The "l" object in minified code)
    // "context: 'et_builder'" is hardcoded in the bundle.
    // "data: { 1: ... }" is the standard key for the content.
    const contentPayload: LibraryItemContent = {
        context: "et_builder",
        data: {
            "1": shortcodeData
        },
        presets: options.presets || {},
        global_colors: options.globalColors || {},
        images: options.images || {}
    };

    // 2. Construct the Outer Library Item (The "c" object in minified code)
    const libraryItem: LibraryItem = {
        title: title,
        content: JSON.stringify(contentPayload), // Stringified as per bundle logic
        status: 'publish',
        width: options.width === 'fullwidth' ? 'fullwidth' : '',
        categories: options.categories || [],
        tags: options.tags || [],
        meta: {
            // These meta keys are critical for Divi to recognize the item type
            _et_pb_module_type: type,
        }
    };

    // 3. Conditional Meta Injection (matches "if (e.post_meta...)" logic)
    if (type === 'row' && options.width) {
        // e.g. "4_4", "1_2,1_2". In the bundle this comes from _et_pb_row_layout
        // We might need to handle this more dynamically if we passed it in options
        // libraryItem.meta._et_pb_row_layout = ...; 
    }

    if (options.isCloudFavorite) {
        libraryItem.meta["et-api-cloud-favorite"] = true;
    }
    
    if (options.thumbnailId) {
        libraryItem.meta._thumbnail_id = options.thumbnailId;
    }

    return libraryItem;
};
