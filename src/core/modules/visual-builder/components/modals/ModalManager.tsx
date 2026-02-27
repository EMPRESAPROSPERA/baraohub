import React, { useState } from 'react';
import { useBuilderStore } from '../../store/useBuilderStore';
import { BaseModal } from '../shared/BaseModal';
import { TextInput } from './fields/TextInput';
import { ColorPicker } from './fields/ColorPicker';
import { SelectField } from './fields/SelectField';
import { RangeSlider } from './fields/RangeSlider';
import { ButtonGroup } from './fields/ButtonGroup';
import { SettingsGroup } from './SettingsGroup';
import { SpacingSettings } from './SpacingSettings';
import { BorderSettings } from './BorderSettings';
import { BoxShadowSettings } from './BoxShadowSettings';
import { Italic } from 'lucide-react';
import { RichTextEditor } from '../shared/RichTextEditor';
import { PresetsDropdown } from './PresetsDropdown';

export const ModalManager: React.FC = () => {
  const activeModal = useBuilderStore(state => state.activeModal);
  const closeModal = useBuilderStore(state => state.closeModal);
  const isModalDocked = useBuilderStore(state => state.isModalDocked);
  const toggleModalDock = useBuilderStore(state => state.toggleModalDock);
  const tree = useBuilderStore(state => state.tree);
  const updateModuleSettings = useBuilderStore(state => state.updateModuleSettings);
  
  const [activeTab, setActiveTab] = useState('content');

  if (!activeModal) return null;

  // Helper to find the node and its settings
  const findNodeRecursive = (nodes: unknown[], id: string): unknown | null => {
     for (const node of nodes) {
        if (node.id === id) return node;
        if (node.children?.length > 0) {
           const found = findNodeRecursive(node.children, id);
           if (found) return found;
        }
     }
     return null;
  };

  const node = findNodeRecursive(tree, activeModal.id);
  const settings = node?.settings || {};

  const handleSave = () => {
     closeModal();
  };

  const updateSetting = (key: string, value: unknown) => {
     updateModuleSettings(activeModal.id, { [key]: value });
  };

  const title = activeModal.type.charAt(0).toUpperCase() + activeModal.type.slice(1);

  // Divi Color Coding
  const displayHeaderColor = activeModal.type === 'section' ? '#2ea3f2' : (activeModal.type === 'row' ? '#81d742' : '#6c7783');

  return (
    <BaseModal
      isOpen={!!activeModal}
      onClose={closeModal}
      onSave={handleSave}
      title={title}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      headerColor={displayHeaderColor}
      isDocked={isModalDocked}
      onDockToggle={toggleModalDock}
      headerActions={
          activeModal.type === 'module' && node ? (
              <PresetsDropdown
                 moduleType={node.moduleType}
                 currentSettings={settings}
                 onApplyPreset={(newSettings) => updateModuleSettings(activeModal.id, newSettings)}
               />
          ) : null
      }
    >
      {activeTab === 'content' && (
         <>
            {(activeModal.type === 'section' || activeModal.type === 'row') && (
               <SettingsGroup title="Background" defaultOpen={true}>
                  <ColorPicker 
                    label="Background Color"
                    value={settings.backgroundColor}
                    onChange={(val) => updateSetting('backgroundColor', val)}
                  />
               </SettingsGroup>
            )}

            {activeModal.type === 'module' && node?.moduleType === 'divi/text' && (
               <SettingsGroup title="Text" defaultOpen={true}>
                  <div className="flex flex-col gap-2">
                     <label className="text-[11px] font-bold text-[#8f969c] uppercase tracking-[1px] leading-none font-sans">Body Content</label>
                     <RichTextEditor 
                       value={settings.text || ''}
                       onChange={(val) => updateSetting('text', val)}
                       label="Text Content"
                     />
                  </div>
               </SettingsGroup>
            )}

            {activeModal.type === 'module' && node?.moduleType === 'divi/button' && (
               <SettingsGroup title="Text" defaultOpen={true}>
                  <div className="space-y-4">
                     <TextInput 
                        label="Button Text"
                        value={settings.text || ''}
                        onChange={(val) => updateSetting('text', val)}
                     />
                     <TextInput 
                        label="Button URL"
                        value={settings.url || '#'}
                        onChange={(val) => updateSetting('url', val)}
                     />
                  </div>
               </SettingsGroup>
            )}

            {activeModal.type === 'module' && node?.moduleType === 'divi/divider' && (
               <SettingsGroup title="General" defaultOpen={true}>
                  <div className="space-y-4">
                     <SelectField 
                       label="Divider Style"
                       value={settings.style || 'solid'}
                       options={[
                          { label: 'Solid', value: 'solid' },
                          { label: 'Dashed', value: 'dashed' },
                          { label: 'Dotted', value: 'dotted' },
                          { label: 'Double', value: 'double' },
                       ]}
                       onChange={(val) => updateSetting('style', val)}
                     />
                     <ColorPicker 
                        label="Divider Color"
                        value={settings.color}
                        onChange={(val) => updateSetting('color', val)}
                     />
                     <RangeSlider 
                        label="Divider Weight"
                        value={parseInt(settings.weight || '1')}
                        min={1} max={20}
                        onChange={(val) => updateSetting('weight', `${val}px`)}
                     />
                     <RangeSlider 
                        label="Width"
                        value={parseInt(settings.width || '100')}
                        min={1} max={100} unit="%"
                        onChange={(val) => updateSetting('width', `${val}%`)}
                     />
                     <ButtonGroup 
                         label="Alignment"
                         value={settings.alignment || 'center'}
                         options={[
                             { label: 'Left', value: 'left' },
                             { label: 'Center', value: 'center' },
                             { label: 'Right', value: 'right' }
                         ]}
                         onChange={(val) => updateSetting('alignment', val)}
                     />
                     <div className="flex items-center gap-3 pt-2">
                        <input 
                          type="checkbox"
                          className="w-4 h-4 text-[#2ea3f2] rounded focus:ring-1 focus:ring-offset-1 focus:ring-[#2ea3f2]"
                          checked={settings.showDivider !== false}
                          onChange={(e) => updateSetting('showDivider', e.target.checked)}
                          id="showDivider"
                        />
                        <label htmlFor="showDivider" className="text-sm font-bold text-gray-700">Show Divider</label>
                     </div>
                  </div>
               </SettingsGroup>
            )}

            {activeModal.type === 'module' && node?.moduleType === 'divi/video' && (
               <SettingsGroup title="Video" defaultOpen={true}>
                  <div className="space-y-4">
                     <TextInput 
                        label="Video URL (YouTube/Vimeo/Direct)"
                        value={settings.src || ''}
                        onChange={(val) => updateSetting('src', val)}
                     />
                  </div>
               </SettingsGroup>
            )}

            {activeModal.type === 'module' && node?.moduleType === 'divi/audio' && (
               <SettingsGroup title="Audio" defaultOpen={true}>
                  <div className="space-y-4">
                     <TextInput 
                        label="Audio File URL"
                        value={settings.audioSrc || ''}
                        onChange={(val) => updateSetting('audioSrc', val)}
                     />
                     <TextInput 
                        label="Title"
                        value={settings.title || 'Audio Title'}
                        onChange={(val) => updateSetting('title', val)}
                     />
                     <TextInput 
                        label="Artist"
                        value={settings.artist || 'Artist Name'}
                        onChange={(val) => updateSetting('artist', val)}
                     />
                     <TextInput 
                        label="Cover Image URL"
                        value={settings.coverImage || ''}
                        onChange={(val) => updateSetting('coverImage', val)}
                     />
                     <ColorPicker 
                        label="Player Background"
                        value={settings.backgroundColor || '#333333'}
                        onChange={(val) => updateSetting('backgroundColor', val)}
                     />
                  </div>
               </SettingsGroup>
            )}

            {activeModal.type === 'module' && node?.moduleType === 'divi/top-icon' && (
               <SettingsGroup title="Icon Settings" defaultOpen={true}>
                  <div className="space-y-4">
                     <SelectField 
                           label="Icon"
                           value={settings.icon || 'Star'}
                           options={[
                               { label: 'Star', value: 'Star' },
                               { label: 'Heart', value: 'Heart' },
                               { label: 'User', value: 'User' },
                               { label: 'Check', value: 'Check' },
                               { label: 'X', value: 'X' },
                               { label: 'Menu', value: 'Menu' },
                               { label: 'Settings', value: 'Settings' },
                               { label: 'AlertCircle', value: 'AlertCircle' },
                               { label: 'ArrowRight', value: 'ArrowRight' },
                               { label: 'Play', value: 'Play' },
                           ]}
                           onChange={(val) => updateSetting('icon', val)}
                        />
                     <ColorPicker 
                        label="Icon Color"
                        value={settings.color || '#7c3aed'}
                        onChange={(val) => updateSetting('color', val)}
                     />
                     <RangeSlider 
                        label="Icon Size"
                        value={parseInt(settings.size || '48')}
                        min={16} max={120}
                        onChange={(val) => updateSetting('size', `${val}px`)}
                     />
                     <div className="flex items-center gap-3 pt-2">
                        <input 
                          type="checkbox"
                          className="w-4 h-4 text-[#2ea3f2] rounded focus:ring-1 focus:ring-offset-1 focus:ring-[#2ea3f2]"
                          checked={settings.circle === true}
                          onChange={(e) => updateSetting('circle', e.target.checked)}
                          id="circle"
                        />
                        <label htmlFor="circle" className="text-sm font-bold text-gray-700">Circle Background</label>
                     </div>
                     {settings.circle && (
                         <ColorPicker 
                            label="Circle Color"
                            value={settings.circleColor || '#e5e7eb'}
                            onChange={(val) => updateSetting('circleColor', val)}
                         />
                     )}
                     <ButtonGroup 
                         label="Alignment"
                         value={settings.alignment || 'center'}
                         options={[
                             { label: 'Left', value: 'left' },
                             { label: 'Center', value: 'center' },
                             { label: 'Right', value: 'right' }
                         ]}
                         onChange={(val) => updateSetting('alignment', val)}
                     />
                      <TextInput 
                        label="Link URL (Optional)"
                        value={settings.url || ''}
                        onChange={(val) => updateSetting('url', val)}
                     />
                  </div>
               </SettingsGroup>
            )}

            {activeModal.type === 'module' && node?.moduleType === 'divi/cta' && (
               <SettingsGroup title="CTA Content" defaultOpen={true}>
                  <div className="space-y-4">
                     <TextInput 
                        label="Title"
                        value={settings.title || 'Call to Action'}
                        onChange={(val) => updateSetting('title', val)}
                     />
                     <TextInput 
                        label="Button Text"
                        value={settings.buttonText || 'Click Here'}
                        onChange={(val) => updateSetting('buttonText', val)}
                     />
                      <TextInput 
                        label="Button URL"
                        value={settings.buttonUrl || '#'}
                        onChange={(val) => updateSetting('buttonUrl', val)}
                     />
                     <RichTextEditor 
                        label="Body Text"
                        value={settings.body || ''}
                        onChange={(val) => updateSetting('body', val)}
                     />
                     <div className="flex items-center gap-3 pt-2">
                        <input 
                          type="checkbox"
                          className="w-4 h-4 text-[#2ea3f2] rounded focus:ring-1 focus:ring-offset-1 focus:ring-[#2ea3f2]"
                          checked={settings.useBackground !== false}
                          onChange={(e) => updateSetting('useBackground', e.target.checked)}
                          id="useBackground"
                        />
                        <label htmlFor="useBackground" className="text-sm font-bold text-gray-700">Use Background Color</label>
                     </div>
                     {settings.useBackground !== false && (
                         <ColorPicker 
                            label="Background Color"
                            value={settings.backgroundColor || '#7c3aed'}
                            onChange={(val) => updateSetting('backgroundColor', val)}
                         />
                     )}
                     <ColorPicker 
                            label="Text Color"
                            value={settings.textColor || '#ffffff'}
                            onChange={(val) => updateSetting('textColor', val)}
                     />
                  </div>
               </SettingsGroup>
            )}

            {activeModal.type === 'module' && node?.moduleType === 'divi/person' && (
               <SettingsGroup title="Person Details" defaultOpen={true}>
                  <div className="space-y-4">
                     <TextInput 
                        label="Name"
                        value={settings.name || 'John Doe'}
                        onChange={(val) => updateSetting('name', val)}
                     />
                     <TextInput 
                        label="Position"
                        value={settings.position || 'CEO'}
                        onChange={(val) => updateSetting('position', val)}
                     />
                     <TextInput 
                        label="Image URL"
                        value={settings.imageUrl || ''}
                        onChange={(val) => updateSetting('imageUrl', val)}
                     />
                     <RichTextEditor 
                        label="Biography"
                        value={settings.bio || ''}
                        onChange={(val) => updateSetting('bio', val)}
                     />
                     <div className="border-t pt-4">
                         <p className="text-xs font-bold text-gray-400 uppercase mb-2">Social Links</p>
                         <TextInput label="Facebook URL" value={settings.facebookUrl || ''} onChange={(val) => updateSetting('facebookUrl', val)} />
                         <div className="h-2"></div>
                         <TextInput label="Twitter URL" value={settings.twitterUrl || ''} onChange={(val) => updateSetting('twitterUrl', val)} />
                         <div className="h-2"></div>
                         <TextInput label="LinkedIn URL" value={settings.linkedinUrl || ''} onChange={(val) => updateSetting('linkedinUrl', val)} />
                     </div>
                  </div>
               </SettingsGroup>
            )}

            {activeModal.type === 'module' && node?.moduleType === 'divi/blurb' && (
               <div className="flex flex-col">
                  <SettingsGroup title="Content" defaultOpen={true}>
                     <div className="space-y-4">
                        <TextInput 
                           label="Title"
                           value={settings.title || ''}
                           onChange={(val) => updateSetting('title', val)}
                        />
                        
                        <div className="flex flex-col gap-2">
                            <label className="text-[11px] font-bold text-[#8f969c] uppercase tracking-[1px] leading-none font-sans">Content</label>
                            <RichTextEditor 
                               value={settings.content || ''}
                               onChange={(val) => updateSetting('content', val)}
                               label="Blurb Content"
                             />
                        </div>
                     </div>
                  </SettingsGroup>

                  {/* Link Options */}
                  <SettingsGroup title="Link">
                      <div className="space-y-4">
                         <TextInput 
                             label="Module Link URL"
                             value={settings.url || ''}
                             onChange={(val) => updateSetting('url', val)}
                         />
                         <div className="flex items-center gap-3">
                              <input 
                                type="checkbox"
                                className="w-4 h-4 text-[#2ea3f2] rounded focus:ring-1 focus:ring-offset-1 focus:ring-[#2ea3f2]"
                                checked={settings.url_new_window === true}
                                onChange={(e) => updateSetting('url_new_window', e.target.checked)}
                                id="url_new_window"
                              />
                              <label htmlFor="url_new_window" className="text-sm font-bold text-gray-700">Open in New Tab</label>
                          </div>
                      </div>
                  </SettingsGroup>

                  <SettingsGroup title="Image & Icon">
                      <div className="space-y-4">
                          <div className="flex items-center gap-3">
                             <input 
                               type="checkbox"
                               className="w-4 h-4 text-[#2ea3f2] rounded focus:ring-1 focus:ring-offset-1 focus:ring-[#2ea3f2]"
                               checked={settings.useIcon !== false}
                               onChange={(e) => updateSetting('useIcon', e.target.checked)}
                               id="useIcon"
                             />
                             <label htmlFor="useIcon" className="text-sm font-bold text-gray-700">Use Icon</label>
                          </div>

                          {settings.useIcon !== false && (
                              <div className="space-y-4 pt-2">
                                  <SelectField 
                                     label="Select Icon"
                                     value={settings.icon || 'image'}
                                     options={[
                                        { label: 'Image (Default)', value: 'image' },
                                        { label: 'Star', value: 'star' },
                                        { label: 'Shield', value: 'shield' },
                                        { label: 'Layout', value: 'layout' },
                                        { label: 'Zap', value: 'zap' },
                                        { label: 'Heart', value: 'heart' },
                                        { label: 'Database', value: 'database' },
                                        { label: 'Code', value: 'code' },
                                        { label: 'Globe', value: 'globe' },
                                     ]}
                                     onChange={(val) => updateSetting('icon', val)}
                                  />

                                  <ColorPicker 
                                     label="Icon Color"
                                     value={settings.iconColor || '#2ea3f2'}
                                     onChange={(val) => updateSetting('iconColor', val)}
                                  />
                                  
                                  <div className="space-y-4 border-t border-[#f1f5f9] pt-4">
                                      <div className="flex items-center gap-3">
                                         <input 
                                           type="checkbox"
                                           className="w-4 h-4 text-[#2ea3f2] rounded focus:ring-1 focus:ring-offset-1 focus:ring-[#2ea3f2]"
                                           checked={settings.use_circle === true}
                                           onChange={(e) => updateSetting('use_circle', e.target.checked)}
                                           id="use_circle"
                                         />
                                         <label htmlFor="use_circle" className="text-sm font-bold text-gray-700">Circle Icon</label>
                                      </div>

                                      {settings.use_circle && (
                                         <div className="space-y-4 pl-4 border-l-2 border-[#f1f5f9] animate-in slide-in-from-left-2 fade-in duration-300">
                                             <ColorPicker 
                                                label="Circle Color"
                                                value={settings.circle_color || '#f4f4f4'}
                                                onChange={(val) => updateSetting('circle_color', val)}
                                             />

                                             <div className="flex items-center gap-3 mt-4">
                                                <input 
                                                  type="checkbox"
                                                  className="w-4 h-4 text-[#2ea3f2] rounded focus:ring-1 focus:ring-offset-1 focus:ring-[#2ea3f2]"
                                                  checked={settings.use_circle_border === true}
                                                  onChange={(e) => updateSetting('use_circle_border', e.target.checked)}
                                                  id="use_circle_border"
                                                />
                                                <label htmlFor="use_circle_border" className="text-sm font-bold text-gray-700">Circle Border</label>
                                             </div>
                                             
                                             {settings.use_circle_border && (
                                                 <ColorPicker 
                                                    label="Border Color"
                                                    value={settings.circle_border_color || '#2ea3f2'}
                                                    onChange={(val) => updateSetting('circle_border_color', val)}
                                                 />
                                             )}
                                         </div>
                                      )}
                                  </div>

                                  <ButtonGroup 
                                      label="Placement"
                                      value={settings.placement || 'top'}
                                      options={[
                                          { label: 'Top', value: 'top' },
                                          { label: 'Left', value: 'left' }
                                      ]}
                                      onChange={(val) => updateSetting('placement', val)}
                                  />
                              </div>
                          )}
                      </div>
                  </SettingsGroup>
               </div>
            )}

            {activeModal.type === 'module' && node?.moduleType === 'divi/testimonial' && (
               <div className="flex flex-col">
                  <SettingsGroup title="Text" defaultOpen={true}>
                     <div className="space-y-4">
                        <TextInput 
                           label="Author"
                           value={settings.author || ''}
                           onChange={(val) => updateSetting('author', val)}
                        />
                        <TextInput 
                           label="Job Title"
                           value={settings.job_title || ''}
                           onChange={(val) => updateSetting('job_title', val)}
                        />
                        <TextInput 
                           label="Company"
                           value={settings.company || ''}
                           onChange={(val) => updateSetting('company', val)}
                        />
                        <div className="flex flex-col gap-2">
                            <label className="text-[11px] font-bold text-[#8f969c] uppercase tracking-[1px] leading-none font-sans">Content</label>
                            <RichTextEditor 
                               value={settings.body || ''}
                               onChange={(val) => updateSetting('body', val)}
                               label="Testimonial Content"
                             />
                        </div>
                     </div>
                  </SettingsGroup>

                  <SettingsGroup title="Image">
                      <div className="space-y-4">
                          <TextInput 
                             label="Portrait Image URL"
                             value={settings.portrait_url || ''}
                             onChange={(val) => updateSetting('portrait_url', val)}
                          />
                      </div>
                  </SettingsGroup>

                  <SettingsGroup title="Link">
                      <div className="space-y-4">
                          <TextInput 
                             label="Module Link URL"
                             value={settings.url || ''}
                             onChange={(val) => updateSetting('url', val)}
                          />
                      </div>
                  </SettingsGroup>

                  <SettingsGroup title="Elements">
                      <div className="space-y-4">
                          <div className="flex items-center gap-3">
                             <input 
                               type="checkbox"
                               className="w-4 h-4 text-[#2ea3f2] rounded focus:ring-1 focus:ring-offset-1 focus:ring-[#2ea3f2]"
                               checked={settings.quote_icon !== false}
                               onChange={(e) => updateSetting('quote_icon', e.target.checked)}
                               id="quote_icon"
                             />
                             <label htmlFor="quote_icon" className="text-sm font-bold text-gray-700">Show Quote Icon</label>
                          </div>
                      </div>
                   </SettingsGroup>
               </div>
            )}

            {activeModal.type === 'module' && node?.moduleType === 'divi/slider' && (
               <div className="flex flex-col">
                  <SettingsGroup title="Content" defaultOpen={true}>
                      <div className="space-y-4">
                          <p className="text-[10px] text-blue-500 font-bold uppercase mb-2">Notice: Multi-slide editor coming soon</p>
                          <TextInput 
                            label="Slider Global Title (Optional)"
                            value={settings.title || ''}
                            onChange={(val) => updateSetting('title', val)}
                          />
                      </div>
                  </SettingsGroup>
                  <SettingsGroup title="Design">
                      <div className="space-y-4">
                          <ColorPicker 
                            label="Controls Color"
                            value={settings.controlsColor || '#ffffff'}
                            onChange={(val) => updateSetting('controlsColor', val)}
                          />
                      </div>
                  </SettingsGroup>
               </div>
            )}

            {activeModal.type === 'module' && node?.moduleType === 'divi/accordion' && (
               <div className="flex flex-col">
                  <SettingsGroup title="General" defaultOpen={true}>
                      <div className="space-y-4 text-center py-6">
                          <p className="text-sm font-medium text-gray-500">Accordion items are managed via the items array in metadata.</p>
                          <p className="text-[10px] text-purple-500 font-bold uppercase">UI for adding/removing items in development</p>
                      </div>
                  </SettingsGroup>
               </div>
            )}

            {activeModal.type === 'module' && node?.moduleType === 'divi/form' && (
               <div className="flex flex-col">
                  <SettingsGroup title="Text" defaultOpen={true}>
                      <div className="space-y-4">
                          <TextInput 
                            label="Form Title"
                            value={settings.title || 'Get In Touch'}
                            onChange={(val) => updateSetting('title', val)}
                          />
                          <TextInput 
                            label="Submit Button Text"
                            value={settings.buttonText || 'Submit'}
                            onChange={(val) => updateSetting('buttonText', val)}
                          />
                      </div>
                  </SettingsGroup>
                  <SettingsGroup title="Success Message">
                      <div className="space-y-4">
                          <RichTextEditor 
                             label="Success Message"
                             value={settings.successMessage || '<p>Thanks for contacting us!</p>'}
                             onChange={(val) => updateSetting('successMessage', val)}
                          />
                      </div>
                  </SettingsGroup>
               </div>
            )}

            {activeModal.type === 'module' && node?.moduleType === 'QueryLoop' && (
               <div className="flex flex-col">
                  <SettingsGroup title="Query Settings" defaultOpen={true}>
                      <div className="space-y-4">
                         <SelectField 
                            label="Data Source (Table)"
                            value={settings.queryTable || 'core_cms_pages'}
                            options={[
                                { label: 'Pages (CMS)', value: 'core_cms_pages' },
                                { label: 'Users', value: 'hub_users' },
                                { label: 'Templates', value: 'builder_presets' },
                                { label: 'Products (Demo)', value: 'products' },
                                { label: 'Posts (Demo)', value: 'posts' }
                            ]}
                            onChange={(val) => updateSetting('queryTable', val)}
                         />
                         <RangeSlider 
                            label="Record Limit"
                            value={parseInt(settings.queryLimit || '6')}
                            min={1} max={50}
                            onChange={(val) => updateSetting('queryLimit', val)}
                         />
                         <ButtonGroup 
                            label="Layout Columns"
                            value={settings.columns || '1'}
                            options={[
                                { label: '1', value: '1' },
                                { label: '2', value: '2' },
                                { label: '3', value: '3' },
                                { label: '4', value: '4' }
                            ]}
                            onChange={(val) => updateSetting('columns', val)}
                         />
                      </div>
                  </SettingsGroup>
                  <SettingsGroup title="Ordering">
                      <div className="space-y-4">
                         <TextInput 
                            label="Order By Column"
                            value={settings.orderPath || 'created_at'}
                            onChange={(val) => updateSetting('orderPath', val)}
                         />
                         <div className="flex items-center gap-3">
                            <input 
                              type="checkbox"
                              className="w-4 h-4 text-[#2ea3f2] rounded focus:ring-1 focus:ring-offset-1 focus:ring-[#2ea3f2]"
                              checked={settings.orderDesc !== false}
                              onChange={(e) => updateSetting('orderDesc', e.target.checked)}
                              id="orderDesc"
                            />
                            <label htmlFor="orderDesc" className="text-sm font-bold text-gray-700">Descending Order</label>
                         </div>
                      </div>
                  </SettingsGroup>
               </div>
            )}

            {!node && <p className="text-red-500 p-4">Error: Node not found (ID: {activeModal.id})</p>}
         </>
      )}

      {activeTab === 'design' && (
         <div className="flex flex-col">
            {/* Spacing Group */}
            <SettingsGroup title="Spacing" defaultOpen={true}>
                <SpacingSettings 
                   settings={settings}
                   onChange={updateSetting}
                />
            </SettingsGroup>

            {/* Border Group */}
            <SettingsGroup title="Border" defaultOpen={true}>
                <BorderSettings 
                   settings={settings}
                   onChange={updateSetting}
                />
            </SettingsGroup>
            
            {/* Sizing Group */}
            <SettingsGroup title="Sizing">
                <div className="space-y-4">
                   <RangeSlider 
                      label="Max Width"
                      value={parseInt(settings.maxWidth || '1080')}
                      min={200} max={1920} step={10}
                      onChange={(val) => updateSetting('maxWidth', `${val}px`)}
                   />
                   
                   <ButtonGroup 
                       label="Alignment"
                       value={settings.alignment || 'center'}
                       options={[
                           { label: 'Left', value: 'left' },
                           { label: 'Center', value: 'center' },
                           { label: 'Right', value: 'right' }
                       ]}
                       onChange={(val) => updateSetting('alignment', val)}
                   />
                </div>
            </SettingsGroup>

            {/* Text Group (Module Specific) */}
            {activeModal.type === 'module' && node?.moduleType === 'divi/tabs' && (
               <div className="flex flex-col">
                  <SettingsGroup title="Content" defaultOpen={true}>
                      <div className="space-y-4 text-center py-6">
                          <p className="text-sm font-medium text-gray-500">Tabs are managed via the items array.</p>
                          <p className="text-[10px] text-purple-500 font-bold uppercase">Multi-item editor development in progress</p>
                      </div>
                  </SettingsGroup>
                  <SettingsGroup title="Design">
                     <div className="space-y-4">
                        <ColorPicker 
                           label="Active Tab Background"
                           value={settings.activeTabBgColor || '#f1f5f9'}
                           onChange={(val) => updateSetting('activeTabBgColor', val)}
                        />
                        <ColorPicker 
                           label="Active Tab Text Color"
                           value={settings.activeTabTextColor || '#2ea3f2'}
                           onChange={(val) => updateSetting('activeTabTextColor', val)}
                        />
                        <ColorPicker 
                           label="Inactive Tab Background"
                           value={settings.inactiveTabBgColor || '#f9f9f9'}
                           onChange={(val) => updateSetting('inactiveTabBgColor', val)}
                        />
                        <ColorPicker 
                           label="Inactive Tab Text Color"
                           value={settings.inactiveTabTextColor || '#666666'}
                           onChange={(val) => updateSetting('inactiveTabTextColor', val)}
                        />
                     </div>
                  </SettingsGroup>
               </div>
            )}

            {activeModal.type === 'module' && node?.moduleType === 'divi/toggle' && (
               <div className="flex flex-col">
                  <SettingsGroup title="Content" defaultOpen={true}>
                     <div className="space-y-4">
                        <TextInput 
                           label="Title"
                           value={settings.title || 'Toggle Title'}
                           onChange={(val) => updateSetting('title', val)}
                        />
                         <RichTextEditor 
                             label="Content"
                             value={settings.content || ''}
                             onChange={(val) => updateSetting('content', val)}
                          />
                        <SelectField 
                           label="State"
                           value={settings.state || 'closed'}
                           options={[
                              { label: 'Closed', value: 'closed' },
                              { label: 'Open', value: 'open' },
                           ]}
                           onChange={(val) => updateSetting('state', val)}
                        />
                     </div>
                  </SettingsGroup>
               </div>
            )}

            {activeModal.type === 'module' && node?.moduleType === 'divi/social-media-follow' && (
               <div className="flex flex-col">
                  <SettingsGroup title="Networks" defaultOpen={true}>
                      <div className="space-y-4 text-center py-6">
                          <p className="text-sm font-medium text-gray-500">Networks list managed in metadata.</p>
                      </div>
                  </SettingsGroup>
                  <SettingsGroup title="Design">
                     <div className="space-y-4">
                         <SelectField 
                           label="Shape"
                           value={settings.shape || 'rounded'}
                           options={[
                              { label: 'Rounded Rectangle', value: 'rounded' },
                              { label: 'Circle', value: 'circle' },
                           ]}
                           onChange={(val) => updateSetting('shape', val)}
                        />
                         <ButtonGroup 
                             label="Alignment"
                             value={settings.alignment || 'left'}
                             options={[
                                 { label: 'Left', value: 'left' },
                                 { label: 'Center', value: 'center' },
                                 { label: 'Right', value: 'right' }
                             ]}
                             onChange={(val) => updateSetting('alignment', val)}
                         />
                     </div>
                  </SettingsGroup>
               </div>
            )}

            {activeModal.type === 'module' && node?.moduleType === 'divi/countdown-timer' && (
               <div className="flex flex-col">
                  <SettingsGroup title="Timer" defaultOpen={true}>
                     <div className="space-y-4">
                        <TextInput 
                           label="Title"
                           value={settings.title || ''}
                           onChange={(val) => updateSetting('title', val)}
                        />
                        <p className="text-xs text-gray-400">Target Date picker coming in logic update.</p>
                     </div>
                  </SettingsGroup>
                  <SettingsGroup title="Design">
                     <div className="space-y-4">
                        <ColorPicker 
                           label="Background Color"
                           value={settings.backgroundColor || '#2ea3f2'}
                           onChange={(val) => updateSetting('backgroundColor', val)}
                        />
                        <ColorPicker 
                           label="Text Color"
                           value={settings.textColor || '#ffffff'}
                           onChange={(val) => updateSetting('textColor', val)}
                        />
                     </div>
                  </SettingsGroup>
               </div>
            )}

            {activeModal.type === 'module' && node?.moduleType === 'divi/map' && (
               <div className="flex flex-col">
                  <SettingsGroup title="Map" defaultOpen={true}>
                     <div className="space-y-4">
                        <TextInput 
                           label="Map Center Address"
                           value={settings.center_address || 'New York, USA'}
                           onChange={(val) => updateSetting('center_address', val)}
                        />
                        <TextInput 
                           label="API Key (Optional)"
                           value={settings.api_key || ''}
                           onChange={(val) => updateSetting('api_key', val)}
                        />
                     </div>
                  </SettingsGroup>
               </div>
            )}

            {activeModal.type === 'module' && node?.moduleType === 'divi/bar-counters' && (
               <div className="flex flex-col">
                  <SettingsGroup title="Counters" defaultOpen={true}>
                      <div className="space-y-4 text-center py-6">
                          <p className="text-sm font-medium text-gray-500">Bar items managed via items array.</p>
                      </div>
                  </SettingsGroup>
                  <SettingsGroup title="Design">
                     <div className="space-y-4">
                         <ColorPicker 
                           label="Bar Color"
                           value={settings.barColor || '#2ea3f2'}
                           onChange={(val) => updateSetting('barColor', val)}
                        />
                     </div>
                  </SettingsGroup>
               </div>
            )}

            {activeModal.type === 'module' && node?.moduleType === 'divi/circle-counter' && (
               <div className="flex flex-col">
                  <SettingsGroup title="Counter" defaultOpen={true}>
                     <div className="space-y-4">
                        <TextInput 
                           label="Title"
                           value={settings.title || 'Circle Counter'}
                           onChange={(val) => updateSetting('title', val)}
                        />
                        <RangeSlider 
                           label="Percentage"
                           value={parseInt(settings.percent || '75')}
                           min={0} max={100}
                           onChange={(val) => updateSetting('percent', val.toString())}
                        />
                     </div>
                  </SettingsGroup>
                  <SettingsGroup title="Design">
                     <div className="space-y-4">
                         <ColorPicker 
                           label="Circle Color"
                           value={settings.circleColor || '#2ea3f2'}
                           onChange={(val) => updateSetting('circleColor', val)}
                        />
                     </div>
                  </SettingsGroup>
               </div>
            )}

            {activeModal.type === 'module' && node?.moduleType === 'divi/number-counter' && (
               <div className="flex flex-col">
                  <SettingsGroup title="Counter" defaultOpen={true}>
                     <div className="space-y-4">
                        <TextInput 
                           label="Title"
                           value={settings.title || 'Number Counter'}
                           onChange={(val) => updateSetting('title', val)}
                        />
                        <TextInput 
                           label="Number"
                           value={settings.number || '100'}
                           onChange={(val) => updateSetting('number', val)}
                        />
                     </div>
                  </SettingsGroup>
                  <SettingsGroup title="Design">
                     <div className="space-y-4">
                         <ColorPicker 
                           label="Text Color"
                           value={settings.textColor || '#2ea3f2'}
                           onChange={(val) => updateSetting('textColor', val)}
                        />
                     </div>
                  </SettingsGroup>
               </div>
            )}

            {activeModal.type === 'module' && node?.moduleType === 'divi/pricing-tables' && (
               <div className="flex flex-col">
                  <SettingsGroup title="Tables" defaultOpen={true}>
                      <div className="space-y-4 text-center py-6">
                          <p className="text-sm font-medium text-gray-500">Pricing items managed via items array.</p>
                      </div>
                  </SettingsGroup>
                  <SettingsGroup title="Design">
                     <div className="space-y-4">
                         <ColorPicker 
                           label="Header/Price Color"
                           value={settings.priceColor || '#2ea3f2'}
                           onChange={(val) => updateSetting('priceColor', val)}
                        />
                        <ColorPicker 
                           label="Featured Highlight Color"
                           value={settings.featuredColor || '#2ea3f2'}
                           onChange={(val) => updateSetting('featuredColor', val)}
                        />
                        <ColorPicker 
                           label="Button Color"
                           value={settings.buttonColor || '#2ea3f2'}
                           onChange={(val) => updateSetting('buttonColor', val)}
                        />
                     </div>
                  </SettingsGroup>
               </div>
            )}

            {/* Batch 4 Settings */}
            {activeModal.type === 'module' && node?.moduleType === 'divi/blog' && (
               <div className="flex flex-col">
                  <SettingsGroup title="Layout" defaultOpen={true}>
                     <div className="space-y-4">
                        <SelectField 
                           label="Layout"
                           value={settings.layout || 'grid'}
                           options={[
                              { label: 'Grid', value: 'grid' },
                              { label: 'Full Width', value: 'fullwidth' },
                           ]}
                           onChange={(val) => updateSetting('layout', val)}
                        />
                        <TextInput 
                           label="Posts Number"
                           value={settings.postCount || '6'}
                           onChange={(val) => updateSetting('postCount', val)}
                        />
                     </div>
                  </SettingsGroup>
               </div>
            )}

            {activeModal.type === 'module' && node?.moduleType === 'divi/portfolio' && (
               <div className="flex flex-col">
                  <SettingsGroup title="Content" defaultOpen={true}>
                     <div className="space-y-4">
                        <TextInput 
                           label="Project Count"
                           value={settings.count || '9'}
                           onChange={(val) => updateSetting('count', val)}
                        />
                     </div>
                  </SettingsGroup>
               </div>
            )}

            {activeModal.type === 'module' && node?.moduleType === 'divi/menu' && (
               <div className="flex flex-col">
                  <SettingsGroup title="Content" defaultOpen={true}>
                      <div className="space-y-4 text-center py-6">
                          <p className="text-sm font-medium text-gray-500">Menu items derived from CMS primary menu.</p>
                      </div>
                  </SettingsGroup>
                  <SettingsGroup title="Design">
                     <div className="space-y-4">
                         <ColorPicker 
                           label="Link Color"
                           value={settings.textColor || '#666666'}
                           onChange={(val) => updateSetting('textColor', val)}
                        />
                     </div>
                  </SettingsGroup>
               </div>
            )}

            {activeModal.type === 'module' && node?.moduleType === 'divi/login' && (
               <div className="flex flex-col">
                  <SettingsGroup title="Text" defaultOpen={true}>
                     <div className="space-y-4">
                        <TextInput 
                           label="Title"
                           value={settings.title || 'Login'}
                           onChange={(val) => updateSetting('title', val)}
                        />
                     </div>
                  </SettingsGroup>
                   <SettingsGroup title="Design">
                     <div className="space-y-4">
                         <ColorPicker 
                           label="Button Color"
                           value={settings.buttonColor || '#2ea3f2'}
                           onChange={(val) => updateSetting('buttonColor', val)}
                        />
                     </div>
                  </SettingsGroup>
               </div>
            )}

            {activeModal.type === 'module' && node?.moduleType === 'divi/search' && (
               <div className="flex flex-col">
                   <SettingsGroup title="Text" defaultOpen={true}>
                     <div className="space-y-4">
                        <TextInput 
                           label="Placeholder Text"
                           value={settings.placeholder || 'Search...'}
                           onChange={(val) => updateSetting('placeholder', val)}
                        />
                     </div>
                  </SettingsGroup>
               </div>
            )}

            {activeModal.type === 'module' && node?.moduleType === 'divi/blurb' ? (
                <>
                    <SettingsGroup title="Title Text">
                         <div className="space-y-4">
                             <ButtonGroup 
                                label="Title Level"
                                value={settings.header_level || 'h4'}
                                options={['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].map(h => ({
                                   label: h.toUpperCase(),
                                   value: h
                                }))}
                                onChange={(val) => updateSetting('header_level', val)}
                             />

                             <SelectField 
                                label="Title Font"
                                value={settings.header_font || 'Default'}
                                options={[
                                   { label: 'Default', value: 'Default' },
                                   { label: 'Arial', value: 'Arial' },
                                   { label: 'Verdana', value: 'Verdana' },
                                   { label: 'Times New Roman', value: 'Times New Roman' },
                                   { label: 'Georgia', value: 'Georgia' },
                                   { label: 'Courier New', value: 'Courier New' },
                                   { label: 'Impact', value: 'Impact' },
                                ]}
                                onChange={(val) => updateSetting('header_font', val)}
                             />

                             <div className="flex gap-4">
                                 <div className="flex-1">
                                    <SelectField 
                                       label="Font Weight"
                                       value={settings.header_font_weight || 'bold'}
                                       options={[
                                          { label: 'Regular', value: 'normal' },
                                          { label: 'Bold', value: 'bold' },
                                          { label: 'Light', value: '100' },
                                          { label: 'Ultra Bold', value: '900' },
                                       ]}
                                       onChange={(val) => updateSetting('header_font_weight', val)}
                                    />
                                 </div>
                                 <div className="flex-1">
                                    <ButtonGroup 
                                       label="Style"
                                       value={settings.header_font_style || ''}
                                       options={[
                                          { label: <Italic size={14} />, value: 'italic', title: 'Italic' },
                                          { label: <span className="text-[10px]">TT</span>, value: 'uppercase', title: 'Uppercase' },
                                       ]}
                                       onChange={(val) => {
                                           const current = settings.header_font_style || '';
                                           const updated = current.includes(val) ? current.replace(val, '') : current + ' ' + val;
                                           updateSetting('header_font_style', updated.trim());
                                       }}
                                    />
                                 </div>
                             </div>

                             <ColorPicker 
                                label="Title Text Color"
                                value={settings.header_text_color || '#333333'}
                                onChange={(val) => updateSetting('header_text_color', val)}
                             />

                             <RangeSlider 
                                label="Title Text Size"
                                value={parseInt(settings.header_font_size || '18')}
                                min={10} max={100}
                                onChange={(val) => updateSetting('header_font_size', val)}
                             />
                         </div>
                    </SettingsGroup>

                    <SettingsGroup title="Body Text">
                         <div className="space-y-4">
                             <SelectField 
                                label="Body Font"
                                value={settings.body_font || 'Default'}
                                options={[
                                   { label: 'Default', value: 'Default' },
                                   { label: 'Arial', value: 'Arial' },
                                   { label: 'Verdana', value: 'Verdana' },
                                   { label: 'Open Sans', value: 'Open Sans' },
                                ]}
                                onChange={(val) => updateSetting('body_font', val)}
                             />

                             <ColorPicker 
                                label="Body Text Color"
                                value={settings.body_text_color || '#666666'}
                                onChange={(val) => updateSetting('body_text_color', val)}
                             />

                             <RangeSlider 
                                label="Body Text Size"
                                value={parseInt(settings.body_font_size || '14')}
                                min={10} max={50}
                                onChange={(val) => updateSetting('body_font_size', val)}
                             />

                             <RangeSlider 
                                label="Body Line Height"
                                value={parseFloat(settings.body_line_height || '1.7')}
                                min={1} max={3} step={0.1}
                                unit="em"
                                onChange={(val) => updateSetting('body_line_height', val)}
                             />
                         </div>
                    </SettingsGroup>
                </>
            ) : activeModal.type === 'module' && (
               <SettingsGroup title="Text">
                 <div className="space-y-4">
                    <ColorPicker 
                       label="Text Color"
                       value={settings.textColor || '#000000'}
                       onChange={(val) => updateSetting('textColor', val)}
                    />
                 </div>
               </SettingsGroup>
            )}

            {/* Box Shadow Group */}
            <SettingsGroup title="Box Shadow">
                <BoxShadowSettings 
                   settings={settings}
                   onChange={updateSetting}
                />
            </SettingsGroup>
         </div>
      )}

      {activeTab === 'advanced' && (
         <div className="flex flex-col">
            <SettingsGroup title="Custom CSS" defaultOpen={true}>
               <div className="p-10 text-center text-gray-400 italic text-[11px] uppercase tracking-wider font-bold">
                  CSS Editor coming soon...
               </div>
            </SettingsGroup>
         </div>
      )}
    </BaseModal>
  );
};
