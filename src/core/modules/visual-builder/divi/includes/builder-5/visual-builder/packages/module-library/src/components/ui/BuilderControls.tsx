
import React from 'react';
import { DiviIcon } from '../../../../ui-library/src/DiviIcon';

interface BuilderControlsProps {
  type: 'section' | 'row' | 'module';
  label?: string;
  onSettings: (e: React.MouseEvent) => void;
  onDuplicate: (e: React.MouseEvent) => void;
  onDelete: (e: React.MouseEvent) => void;
  onSave?: (e: React.MouseEvent) => void;
  onAdd?: (e: React.MouseEvent) => void;
  dragHandleProps?: unknown; // Props for dnd-kit or react-dnd
}

export const BuilderControls: React.FC<BuilderControlsProps> = ({
  type,
  label,
  onSettings,
  onDuplicate,
  onDelete,
  onSave,
  onAdd,
  dragHandleProps
}) => {
  
  // The class determines the color schema based on CSS rules
  const typeClass = type; 

  return (
    <div 
      className={`et-vb-module-control-bar ${typeClass} visible`}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Drag Handle */}
      <div className="et-vb-handle" {...dragHandleProps} title="Move">
        {/* We use divi/move. If dragHandleProps are used, this element becomes the drag initiator */}
        <DiviIcon name="move" width={16} height={16} color="#fff" />
      </div>

      {/* Label (Optional) */}
      {label && (
        <span className="text-[10px] text-white font-bold uppercase tracking-wider px-1 select-none mr-1">
          {label}
        </span>
      )}

      {/* Toolbar Actions */}
      <button className="et-vb-control-button" onClick={onSettings} title="Settings">
        <DiviIcon name="settings-enhancement" width={16} height={16} color="#fff" />
      </button>

      <button className="et-vb-control-button" onClick={onDuplicate} title="Duplicate">
        <DiviIcon name="duplicate" width={16} height={16} color="#fff" />
      </button>
      
      {onSave && (
        <button className="et-vb-control-button" onClick={onSave} title="Save to Library">
           <DiviIcon name="save-enhancement" width={14} height={14} color="#fff" />
        </button>
      )}

      {onAdd && (
        <button className="et-vb-control-button" onClick={onAdd} title="Add New">
             <DiviIcon name="add" width={16} height={16} color="#fff" />
        </button>
      )}

      <button className="et-vb-control-button" onClick={onDelete} title="Delete">
        <DiviIcon name="delete" width={16} height={16} color="#fff" />
      </button>
    </div>
  );
};

// --- Insertion Point Component (Add Button) ---

interface InsertionPointProps {
  type: 'section' | 'row' | 'module';
  onClick: () => void;
  visible?: boolean; // Controlled by parent hover
}

export const InsertionPoint: React.FC<InsertionPointProps> = ({ type, onClick, visible }) => {
  const colorClass = type === 'section' ? 'et-vb-add-section' : type === 'row' ? 'et-vb-add-row' : 'et-vb-add-module';
  
  return (
    <div 
      className={`et-vb-insertion-point ${visible ? 'visible' : ''} ${type === 'module' ? 'bottom-0 translate-y-1/2' : 'bottom-0'}`}
      style={{ bottom: type === 'module' ? '-14px' : '0' }} // Adjust positioning to sit on the edge
    >
      <div className="et-vb-item-addable-button">
        <button 
          className={colorClass} 
          onClick={(e) => { e.stopPropagation(); onClick(); }}
          title={`Add New ${type}`}
        >
          <DiviIcon name="add" width={14} height={14} color="#fff" />
        </button>
      </div>
    </div>
  );
};
