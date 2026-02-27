import React, { useEffect, useState } from 'react';
import { useDiviStore } from '../../../../data-store/src/document-store';
import { Icon as DiviIcon } from '../../../../icon-library/src/Icon';
import { LibraryItem } from '../../../../data-store/types/divi-types';

export const LibraryModal: React.FC = () => {
  const closeModal = useDiviStore(state => state.closeModal);
  
  // Reverse Engineered State Logic from bundle.modals.js
  const [activeTab, setActiveTab] = useState<'layouts' | 'modules'>('layouts');
  const [cloudItems, setCloudItems] = useState<LibraryItem[]>([]);
  const [localItems, setLocalItems] = useState<LibraryItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Simulate "et_cloud_download" behavior with Authentic Data Structure
  useEffect(() => {
    setIsLoading(true);
    setTimeout(() => {
      setLocalItems([
        { 
            id: '1', 
            title: 'My Custom Header', 
            status: 'publish',
            width: '',
            categories: [], 
            tags: [], 
            meta: { _et_pb_module_type: 'module' }, 
            content: '{}',
            scope: 'local',
            type: 'module'
        },
        { 
            id: '2', 
            title: 'Contact Page V1', 
            status: 'publish',
            width: '',
            categories: [], 
            tags: [], 
            meta: { _et_pb_module_type: 'layout' }, 
            content: '{}',
            scope: 'local',
            type: 'layout'
        },
      ]);
      setCloudItems([
        { 
            id: '3', 
            title: 'Agency Landing Page', 
            status: 'publish',
            width: '',
            categories: [12], 
            tags: [], 
            meta: { _et_pb_module_type: 'layout' }, 
            content: '{}',
            scope: 'global',
            type: 'layout',
            thumbnail: 'https://via.placeholder.com/150' 
        },
        { 
            id: '4', 
            title: 'Portfolio Grid', 
            status: 'publish',
            width: '',
            categories: [], 
            tags: [5], 
            meta: { _et_pb_module_type: 'module' }, 
            content: '{}',
            scope: 'global',
            type: 'module',
            thumbnail: 'https://via.placeholder.com/150' 
        },
      ]);
      setIsLoading(false);
    }, 800);
  }, []);

  return (
    <div className="et-vb-modal-wrapper" style={{ zIndex: 99999 }}>
      <div 
        className="et-fb-modal-settings-container et-fb-modal-library"
        style={{
          position: 'fixed',
          top: '10%',
          left: '50%',
          transform: 'translateX(-50%)',
          width: '800px',
          height: '600px',
          backgroundColor: '#323741',
          borderRadius: '5px',
          boxShadow: '0 5px 30px rgba(0,0,0,0.3)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          fontFamily: 'Open Sans, sans-serif'
        }}
      >
        {/* Header - Matches standard Divi Modal Header */}
        <div className="et-fb-modal-header" style={{
          padding: '15px 20px',
          backgroundColor: '#2e333d',
          borderBottom: '1px solid #3e444e',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          cursor: 'move'
        }}>
          <h3 style={{ margin: 0, color: '#fff', fontSize: '16px', fontWeight: 600 }}>
            Load From Library
          </h3>
          <div className="et-fb-modal-close" onClick={() => closeModal('library')} style={{ cursor: 'pointer', color: '#fff' }}>
            <DiviIcon name="close" />
          </div>
        </div>

        {/* Tabs - Reverse Engineered Structure */}
        <div className="et-fb-modal-tabs" style={{
          display: 'flex',
          backgroundColor: '#323741',
          padding: '0 20px',
          borderBottom: '1px solid #3e444e'
        }}>
          {['layouts', 'modules'].map((tab) => (
            <div 
              key={tab}
              onClick={() => setActiveTab(tab as unknown)}
              style={{
                padding: '15px 20px',
                color: activeTab === tab ? '#fff' : '#888',
                borderBottom: activeTab === tab ? '2px solid #2ea3f2' : '2px solid transparent',
                cursor: 'pointer',
                fontWeight: 600,
                fontSize: '14px',
                textTransform: 'capitalize',
                transition: 'all 0.3s'
              }}
            >
              {tab === 'layouts' ? 'Premade Layouts' : 'Your Saved Layouts'}
            </div>
          ))}
        </div>

        {/* Content Area */}
        <div className="et-fb-modal-content" style={{
          flex: 1,
          padding: '30px',
          overflowY: 'auto',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
          gap: '20px'
        }}>
          {isLoading ? (
            <div style={{ color: '#fff', gridColumn: '1/-1', textAlign: 'center', padding: '50px' }}>
              Loading Library...
            </div>
          ) : (
            (activeTab === 'layouts' ? cloudItems : localItems).map(item => (
              <div key={item.id} className="et-fb-library-item" style={{
                backgroundColor: '#3e444e',
                borderRadius: '4px',
                overflow: 'hidden',
                cursor: 'pointer',
                transition: 'transform 0.2s'
              }}>
                <div style={{
                  height: '140px',
                  backgroundColor: '#2e333d',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#666'
                }}>
                  {item.thumbnail ? (
                    <img src={item.thumbnail} alt={item.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <DiviIcon name={item.type === 'layout' ? 'layout' : 'module'} width={40} height={40} />
                  )}
                </div>
                 <div style={{ padding: '15px' }}>
                   <div style={{ color: '#fff', fontWeight: 600, marginBottom: '5px' }}>{item.title}</div>
                   <div style={{ color: '#888', fontSize: '12px' }}>{item.scope}</div>
                 </div>
              </div>
            ))
          )}
        </div>
        
        {/* Footer */}
        <div className="et-fb-modal-footer" style={{
           padding: '15px 20px',
           backgroundColor: '#2e333d',
           borderTop: '1px solid #3e444e',
           textAlign: 'right'
        }}>
           {/* Footer Actions if needed */}
        </div>
      </div>
    </div>
  );
};
