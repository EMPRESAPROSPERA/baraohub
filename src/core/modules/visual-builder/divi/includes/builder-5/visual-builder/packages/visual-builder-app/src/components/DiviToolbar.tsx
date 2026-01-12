import React from 'react';

interface DiviToolbarProps {
    onSettings?: () => void;
    onDuplicate?: () => void;
    onDelete?: () => void;
    onSave?: () => void;
    onLibrary?: () => void;
    // Contextual coloring if needed, though mostly handled by CSS parents
    color?: string; 
}

export const DiviToolbar: React.FC<DiviToolbarProps> = ({
    onSettings,
    onDuplicate,
    onDelete,
    onSave,
    onLibrary
}) => {
    return (
        <div className="et-vb-module-options">
            {/* Move Handle */}
            <div className="et-vb-module-options-handle" data-drag-handle>
                <svg className="et-vb-icon" width="28" height="28" viewBox="0 0 28 28">
                     <path d="M14 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 14c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm6-8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm-6 0c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm-6 0c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z"></path>
                </svg>
            </div>
            
            {/* Settings Button */}
            <button className="et-vb-module-options-button" onClick={onSettings} title="Settings">
                 <svg className="et-vb-icon" width="28" height="28" viewBox="0 0 28 28">
                    <path d="M22.8 12.6l-2-3.5 1-1.7c.3-.5.1-1.1-.3-1.4l-1.8-1c-.5-.3-1.1-.1-1.4.3l-1 1.7-4-1v-2c0-.6-.4-1-1-1h-2c-.6 0-1 .4-1 1v2l-4 1-1-1.7c-.3-.5-1-.6-1.4-.3l-1.8 1c-.5.3-.6 1-.3 1.4l1 1.7-2 3.5-1.9-.3c-.6-.1-1.1.3-1.2.9l-.3 2.1c-.1.6.3 1.1.9 1.2l1.9.3.9 3.9-1.5 1.3c-.4.4-.5 1-.1 1.5l1.4 1.8c.4.4 1 .5 1.5.1l1.5-1.3 2.6 3-1 1.7c-.3.5-.1 1.1.3 1.4l1.8 1c.5.3 1.1.1 1.4-.3l1-1.7 4 1v2c0 .6.4 1 1 1h2c.6 0 1-.4 1-1v-2l4-1 1 1.7c.3.5 1 .6 1.4.3l1.8-1c.5-.3.6-1 .3-1.4l-1-1.7 2-3.5 1.9.3c.6.1 1.1-.3 1.2-.9l.3-2.1c.1-.6-.3-1.1-.9-1.2l-1.9-.3-.9-3.9 1.5-1.3c.4-.4.5-1 .1-1.5l-1.4-1.8c-.4-.4-1-.5-1.5-.1l-1.5 1.3-2.6-3 1.1-1.8zM14 18c-2.2 0-4-1.8-4-4s1.8-4 4-4 4 1.8 4 4-1.8 4-4 4z"></path>
                 </svg>
            </button>

            {/* Duplicate Button */}
            <button className="et-vb-module-options-button" onClick={onDuplicate} title="Duplicate">
                 <svg className="et-vb-icon" width="28" height="28" viewBox="0 0 28 28">
                    <path d="M9 2c-1.1 0-2 .9-2 2v12h2V4h11v2h2V4c0-1.1-.9-2-2-2H9zm4 4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2H13zm0 2h11v12H13V8z"></path>
                 </svg>
            </button>

             {/* Save/Library Button */}
             <button className="et-vb-module-options-button" onClick={onLibrary || onSave} title="Save to Library">
                 <svg className="et-vb-icon" width="28" height="28" viewBox="0 0 28 28">
                    <path d="M14 6c-4.4 0-8 3.6-8 8s3.6 8 8 8 8-3.6 8-8-3.6-8-8-8zm-1 4h2v3h3v2h-3v3h-2v-3h-3v-2h3v-3z"></path>
                 </svg>
            </button>

             {/* Delete Button */}
             <button className="et-vb-module-options-button" onClick={onDelete} title="Delete">
                 <svg className="et-vb-icon" width="28" height="28" viewBox="0 0 28 28">
                    <path d="M8 8v14c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V8H8zm2 2h2v10h-2V10zm4 0h2v10h-2V10zm6-6h-5.5L13 2.5h-3L8.5 4H3v2h17V4z"></path>
                 </svg>
            </button>
        </div>
    );
};
