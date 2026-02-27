import React, { useState } from 'react';
import { useDiviStore } from '../../../data-store/src/document-store';
import { Icon } from '../../../icon-library/src/Icon';
import { ColorPicker, Range, Select, Text, Upload } from '../../../field-library/src';


export const SettingsPanel: React.FC = () => {
    const settings = useDiviStore((state) => state.settings);
    const updateSetting = useDiviStore((state) => state.updateSetting);

    const [activeTab, setActiveTab] = useState<'content' | 'design' | 'advanced'>('content');

    const handleTabChange = (tab: 'content' | 'design' | 'advanced') => {
        setActiveTab(tab);
    };

    return (
        <div className="et-core-modal-content-wrapper">
             <div className="et-vb-modal-header" style={{ 
                 display: 'flex', 
                 alignItems: 'center', 
                 justifyContent: 'space-between',
                 padding: '15px 20px',
                 borderBottom: '1px solid rgba(255,255,255,0.1)',
                 background: '#2e3344'
             }}>
                 <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 600, color: '#fff' }}>Page Settings</h3>
                 <div className="et-vb-modal-close" style={{ cursor: 'pointer', color: '#ccc' }}>&times;</div>
             </div>
             <div className="et-core-modal-tabs-wrapper" style={{ background: '#2e3344', padding: '0 20px' }}>
                <ul className="et-core-tabs" style={{ display: 'flex', gap: '20px', padding: 0, margin: 0, listStyle: 'none', borderBottom: '2px solid transparent' }}>
                    <li className={activeTab === 'content' ? 'ui-state-active' : ''} style={{ padding: '15px 0', borderBottom: activeTab === 'content' ? '2px solid #2e78ed' : '2px solid transparent', cursor: 'pointer' }}>
                        <a href="#" onClick={(e) => { e.preventDefault(); handleTabChange('content'); }} style={{ color: activeTab === 'content' ? '#fff' : '#aaa', textDecoration: 'none', fontWeight: 600, fontSize: '13px' }}>Content</a>
                    </li>
                    <li className={activeTab === 'design' ? 'ui-state-active' : ''} style={{ padding: '15px 0', borderBottom: activeTab === 'design' ? '2px solid #2e78ed' : '2px solid transparent', cursor: 'pointer' }}>
                        <a href="#" onClick={(e) => { e.preventDefault(); handleTabChange('design'); }} style={{ color: activeTab === 'design' ? '#fff' : '#aaa', textDecoration: 'none', fontWeight: 600, fontSize: '13px' }}>Design</a>
                    </li>
                    <li className={activeTab === 'advanced' ? 'ui-state-active' : ''} style={{ padding: '15px 0', borderBottom: activeTab === 'advanced' ? '2px solid #2e78ed' : '2px solid transparent', cursor: 'pointer' }}>
                        <a href="#" onClick={(e) => { e.preventDefault(); handleTabChange('advanced'); }} style={{ color: activeTab === 'advanced' ? '#fff' : '#aaa', textDecoration: 'none', fontWeight: 600, fontSize: '13px' }}>Advanced</a>
                    </li>
                </ul>
            </div>

            <div className="et-core-modal-content">
                {activeTab === 'content' && (
                    <div className="et-core-form" style={{ padding: '20px' }}>
                        <div className="et-core-control-group" style={{ marginBottom: '20px', display: 'flex', flexDirection: 'column', gap: '15px' }}>
                            <h3 className="et-core-control-group-title" style={{ fontSize: '14px', fontWeight: 700, marginBottom: '10px', color: '#fff', textTransform: 'uppercase' }}>Page</h3>
                            <div style={{ position: 'relative' }}>
                                <Text
                                    label="Page Title"
                                    value={settings.postTitle || ''}
                                    onChange={(val) => updateSetting('postTitle', val)}
                                    aiEnabled={true}
                                />
                            </div>
                            <div style={{ position: 'relative' }}>
                                <Text
                                    label="Excerpt"
                                    value={settings.postExcerpt || ''}
                                    onChange={(val) => updateSetting('postExcerpt', val)}
                                    placeholder="Write a short excerpt..."
                                    aiEnabled={true}
                                />
                            </div>
                            <div style={{ position: 'relative' }}>
                                <Upload
                                    label="Featured Image"
                                    value={settings.postImageUrl || ''}
                                    onChange={(val) => updateSetting('postImageUrl', val)}
                                />
                            </div>
                        </div>
                        <div className="et-core-control-group" style={{ marginBottom: '20px', display: 'flex', flexDirection: 'column', gap: '15px' }}>
                             <h3 className="et-core-control-group-title" style={{ fontSize: '14px', fontWeight: 700, marginBottom: '10px', color: '#fff', textTransform: 'uppercase' }}>Background</h3>
                             <ColorPicker
                                label="Content Area Background Color"
                                value={settings.contentAreaBackgroundColor || 'rgba(255,255,255,0)'}
                                onChange={(val) => updateSetting('contentAreaBackgroundColor', val)}
                             />
                              <ColorPicker
                                label="Section Background Color"
                                value={settings.sectionBackgroundColor || '#ffffff'}
                                onChange={(val) => updateSetting('sectionBackgroundColor', val)}
                             />
                        </div>
                    </div>
                )}

                {activeTab === 'design' && (
                    <div className="et-core-form">
                        <div className="et-core-control-group">
                            <h3 className="et-core-control-group-title">Spacing</h3>
                             <Range
                                label="Gutter Width"
                                value={settings.pageGutterWidth ? `${settings.pageGutterWidth}` : '3'}
                                onChange={(val) => updateSetting('pageGutterWidth', val)}
                                min={1}
                                max={4}
                                step={1}
                                defaultUnit=""
                             />
                        </div>
                         <div className="et-core-control-group">
                            <h3 className="et-core-control-group-title">Text</h3>
                             <ColorPicker
                                label="Light Text Color"
                                value={settings.lightTextColor || '#ffffff'}
                                onChange={(val) => updateSetting('lightTextColor', val)}
                             />
                              <ColorPicker
                                label="Dark Text Color"
                                value={settings.darkTextColor || '#666666'}
                                onChange={(val) => updateSetting('darkTextColor', val)}
                             />
                        </div>
                    </div>
                )}

                {activeTab === 'advanced' && (
                    <div className="et-core-form">
                        <div className="et-core-control-group">
                            <h3 className="et-core-control-group-title">Visibility</h3>
                             <Select
                                label="Horizontal Overflow"
                                value={settings.overflowX || 'default'}
                                onChange={(val) => updateSetting('overflowX', val)}
                                options={[
                                    { label: 'Default', value: 'default' },
                                    { label: 'Hidden', value: 'hidden' },
                                    { label: 'Scroll', value: 'scroll' },
                                    { label: 'Auto', value: 'auto' },
                                    { label: 'Visible', value: 'visible' },
                                ]}
                                description="Control element overflow on the X axis."
                             />
                             <Select
                                label="Vertical Overflow"
                                value={settings.overflowY || 'default'}
                                onChange={(val) => updateSetting('overflowY', val)}
                                options={[
                                    { label: 'Default', value: 'default' },
                                    { label: 'Hidden', value: 'hidden' },
                                    { label: 'Scroll', value: 'scroll' },
                                    { label: 'Auto', value: 'auto' },
                                    { label: 'Visible', value: 'visible' },
                                ]}
                                description="Control element overflow on the Y axis."
                             />
                        </div>

                         <div className="et-core-control-group">
                            <h3 className="et-core-control-group-title">Custom CSS</h3>
                             <Text
                                label="Custom CSS"
                                value={settings.customCss || ''}
                                onChange={(val) => updateSetting('customCss', val)}
                                placeholder=".my-class { color: red; }"
                             />
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};
