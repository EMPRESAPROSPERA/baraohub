import React, { useState } from 'react';
import { cn } from '@/core/ui/utils';
import { DiviInput } from './DiviInput';
import { DiviSelect } from './DiviSelect';

export const DiviSettingsPanel: React.FC = () => {
    const [activeTab, setActiveTab] = useState<'content' | 'design' | 'advanced'>('content');

    return (
        <div className="et-vb-settings-panel">
            {/* Tabs Navigation */}
            <div className="et-vb-field-input-button-options-wrap et-vb-field-input-button-options-wrap--tab-ui et-vb-field-input-button-options-wrap--justified">
                <div 
                    className={cn(
                        "et-vb-field-input-button-option et-vb-field-input-button-option--tab-ui", 
                        activeTab === 'content' && "et-vb-field-input-button-option--selected"
                    )}
                    onClick={() => setActiveTab('content')}
                >
                    Content
                </div>
                <div 
                    className={cn(
                        "et-vb-field-input-button-option et-vb-field-input-button-option--tab-ui", 
                        activeTab === 'design' && "et-vb-field-input-button-option--selected"
                    )}
                    onClick={() => setActiveTab('design')}
                >
                    Design
                </div>
                <div 
                    className={cn(
                        "et-vb-field-input-button-option et-vb-field-input-button-option--tab-ui", 
                        activeTab === 'advanced' && "et-vb-field-input-button-option--selected"
                    )}
                    onClick={() => setActiveTab('advanced')}
                >
                    Advanced
                </div>
            </div>

            {/* Content Area */}
            <div className="et-vb-settings-content et-vb-modal-panel divi-panel-padding">
                {activeTab === 'content' && (
                    <div className="divi-control-group">
                        <div className="divi-field-spacing">
                            <DiviInput 
                                label="Admin Label" 
                                placeholder="New Module" 
                                description="This will change the label of the module in the builder for easy identification."
                            />
                        </div>
                        <div className="divi-field-spacing">
                            <DiviSelect 
                                label="Background Color"
                                options={[
                                    { label: 'Default', value: 'default' },
                                    { label: 'Red', value: 'red' },
                                    { label: 'Blue', value: 'blue' }
                                ]}
                            />
                        </div>
                    </div>
                )}
                
                {activeTab === 'design' && (
                    <div className="divi-control-group">
                         <div className="divi-label divi-label-margin" style={{ textAlign: 'center', marginTop: '20px', color: 'var(--divi-text-secondary)' }}>
                             Design settings coming soon...
                         </div>
                    </div>
                )}

                {activeTab === 'advanced' && (
                     <div className="divi-control-group">
                        <div className="divi-field-spacing">
                            <DiviInput label="CSS ID" placeholder="my_module_id" />
                        </div>
                        <div className="divi-field-spacing">
                            <DiviInput label="CSS Class" placeholder="my_custom_class" />
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
