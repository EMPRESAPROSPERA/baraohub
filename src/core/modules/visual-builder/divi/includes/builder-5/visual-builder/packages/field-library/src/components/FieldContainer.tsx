import React from 'react';
import { Icon } from '../../../icon-library/src/Icon';

interface FieldContainerProps {
  label: string;
  description?: string;
  children: React.ReactNode;
  onReset?: () => void;
  hasDynamicContent?: boolean;
  aiEnabled?: boolean;
}

export const FieldContainer: React.FC<FieldContainerProps> = ({
  label,
  description,
  children,
  onReset,
  hasDynamicContent,
  aiEnabled
}) => {
  return (
    <div className="et-core-control-container et-core-control-container--full">
      <div className="et-core-control-header">
        <h4 className="et-core-control-title">{label}</h4>
        <div className="et-core-control-header-actions">
           {aiEnabled && (
             <button className="et-core-control-button et-core-control-button--ai" title="Generate with AI">
                <Icon name="ai-no-gradient" width={16} height={16} />
             </button>
           )}
           {hasDynamicContent && (
             <button className="et-core-control-button et-core-control-button--dynamic-content" title="Dynamic Content">
                <Icon name="dynamic-content" width={12} height={12} />
             </button>
           )}
           {onReset && (
             <button className="et-core-control-button et-core-control-button--reset" title="Reset" onClick={onReset}>
                <Icon name="reset" width={12} height={12} />
             </button>
           )}
        </div>
      </div>
      <div className="et-core-control-content">
        {children}
      </div>
      {description && <div className="et-core-control-description">{description}</div>}
    </div>
  );
};
