import React from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { X, Check, ArrowLeftToLine, ArrowRightToLine } from 'lucide-react';

interface BaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
  title: string;
  children: React.ReactNode;
  tabs?: { id: string; label: string }[];
  activeTab?: string;
  onTabChange?: (tab: string) => void;
  headerColor?: string;
  isDocked?: boolean;
  onDockToggle?: () => void;
  headerActions?: React.ReactNode;
}

export const BaseModal: React.FC<BaseModalProps> = ({ 
  isOpen, 
  onClose, 
  onSave, 
  title, 
  children,
  tabs = [
    { id: 'content', label: 'Content' },
    { id: 'design', label: 'Design' },
    { id: 'advanced', label: 'Advanced' }
  ],
  activeTab = 'content',
  onTabChange,
  headerColor = '#2ea3f2',
  isDocked = false,
  onDockToggle,
  headerActions
}) => {
  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        {!isDocked && <Dialog.Overlay className="fixed inset-0 bg-[#26292c]/60 backdrop-blur-[2px] z-[10000] animate-in fade-in duration-300" />}
        <Dialog.Content 
          className={`fixed z-[10001] bg-white shadow-[0_20px_60px_rgba(0,0,0,0.3)] animate-in duration-300 overflow-hidden flex flex-col border border-gray-200 ${
            isDocked 
              ? 'left-0 top-0 bottom-0 w-[380px] h-full translate-x-0 translate-y-0 rounded-none slide-in-from-left' 
              : 'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[620px] h-[700px] max-h-[90vh] rounded-md zoom-in-95'
          }`}
        >
          
          {/* Header - Divi Exact 50px */}
          <div 
            className="text-white px-5 h-[50px] flex justify-between items-center shadow-[0_2px_10px_rgba(0,0,0,0.1)] relative z-20 transition-colors"
            style={{ backgroundColor: headerColor }}
          >
            <div className="flex items-center gap-4 overflow-hidden">
                <Dialog.Title asChild>
                  <h2 className="font-semibold text-[14px] uppercase tracking-[1.2px] truncate">{title} Settings</h2>
                </Dialog.Title>
                <Dialog.Description className="sr-only">
                  Edit {title} settings and design configurations.
                </Dialog.Description>
                {headerActions}
            </div>
            <div className="flex gap-2 shrink-0">
              <button 
                onClick={onDockToggle}
                className="hover:bg-black/10 p-1.5 rounded-full transition-all active:scale-95"
                title={isDocked ? "Undock" : "Dock to Side"}
              >
                {isDocked ? <ArrowRightToLine size={14} /> : <ArrowLeftToLine size={14} />}
              </button>
              <button 
                onClick={onClose}
                className="hover:bg-black/10 p-1.5 rounded-full transition-all active:scale-95"
                title="Close"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* Tabs - Divi Light Blue/Gray Tint #f1f5f9 */}
          <div className="flex bg-[#f1f5f9] border-b border-gray-200 relative z-10 shrink-0">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => onTabChange?.(tab.id)}
                className={`relative px-4 py-3.5 text-[12px] font-bold uppercase tracking-[1px] transition-all duration-300 flex-1 whitespace-nowrap ${
                  activeTab === tab.id 
                    ? 'text-[#2ea3f2] bg-white' 
                    : 'text-[#8f969c] hover:text-gray-800 hover:bg-[#e9eff5]'
                }`}
                style={{ color: activeTab === tab.id ? headerColor : undefined }}
              >
                {tab.label}
                {activeTab === tab.id && (
                   <span 
                    className="absolute bottom-0 left-0 w-full h-[3px] z-20" 
                    style={{ backgroundColor: headerColor }}
                   />
                )}
              </button>
            ))}
          </div>

          {/* Body - Flex Grow to absorb space and prevent jumping */}
          <div className="flex-1 overflow-y-auto p-0 bg-white animate-in fade-in duration-300 flex flex-col">
            {children}
          </div>

          {/* Footer - Sticky Bottom */}
          <div className="bg-[#32373c] h-[55px] px-4 flex justify-between items-center border-t border-gray-700 shrink-0">
             <button 
               onClick={onClose}
               className="text-gray-400 hover:text-white transition-colors p-2"
             >
               <X size={20} />
             </button>
             <button 
               onClick={onSave}
               className="bg-[#81d742] text-white w-10 h-10 rounded shadow-lg flex items-center justify-center hover:scale-110 active:scale-95 transition-all"
               title="Save Changes"
             >
               <Check size={24} strokeWidth={3} />
             </button>
          </div>

        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
