import React from 'react';
import { FieldContainer } from './FieldContainer';
import { Icon } from '../../../icon-library/src/Icon';

interface UploadProps {
  label: string;
  description?: string;
  value: string;
  onChange: (value: string) => void;
}

export const Upload: React.FC<UploadProps> = ({
  label,
  description,
  value,
  onChange,
}) => {
  return (
    <FieldContainer label={label} description={description} hasDynamicContent>
      <div className="et-core-control-upload-wrapper">
         <div className="et-core-control-upload-preview">
             {value ? (
                 <img src={value} alt="Preview" style={{ maxWidth: '100%', maxHeight: '100px', display: 'block' }} />
             ) : (
                 <div className="et-core-control-upload-placeholder" style={{ 
                     background: '#f1f5f9', 
                     border: '1px dashed #d2d7e4', 
                     padding: '20px', 
                     textAlign: 'center',
                     borderRadius: '3px',
                     color: '#a2acc7'
                 }}>
                     <Icon name="image" width={24} height={24} />
                     <div style={{ fontSize: '12px', marginTop: '5px' }}>No Image Selected</div>
                 </div>
             )}
         </div>
         <button 
            className="et-core-button et-core-control-upload-button"
            onClick={() => alert('Media Library Modal Placeholder')}
            style={{ marginTop: '10px' }}
         >
             <Icon name="plus" width={12} height={12} style={{ marginRight: '5px' }} />
             Upload Image
         </button>
         {value && (
             <button 
                className="et-core-button et-core-button-danger et-core-control-upload-remove"
                onClick={() => onChange('')}
                style={{ marginTop: '10px', marginLeft: '5px' }}
             >
                 <Icon name="delete" width={12} height={12} />
             </button>
         )}
      </div>
    </FieldContainer>
  );
};
