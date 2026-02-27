import React, { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface MediaLibraryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (url: string) => void;
}

interface MediaFile {
  name: string;
  url: string;
}

export const MediaLibraryModal: React.FC<MediaLibraryModalProps> = ({ isOpen, onClose, onSelect }) => {
  const [images, setImages] = useState<MediaFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isOpen) {
      loadImages();
    }
  }, [isOpen]);

  const loadImages = async () => {
    setLoading(true);
    try {
      // Try to list from 'images' bucket, fallback to 'public' or mock if fails
      const { data, error } = await supabase.storage.from('images').list();
      
      if (error) {
         // Fallback for POC if bucket doesn't exist yet
         console.warn('Bucket "images" not found, showing mock gallery for POC');
         setImages([
             { name: 'placeholder-1.jpg', url: 'https://via.placeholder.com/800x600?text=Image+1' },
             { name: 'placeholder-2.jpg', url: 'https://via.placeholder.com/800x600?text=Image+2' },
             { name: 'placeholder-3.jpg', url: 'https://via.placeholder.com/400x300?text=Image+3' },
             { name: 'placeholder-4.jpg', url: 'https://via.placeholder.com/150' },
         ]);
      } else if (data) {
         const publicUrls = data.map(file => {
             const { data: publicUrlData } = supabase.storage.from('images').getPublicUrl(file.name);
             return {
                 name: file.name,
                 url: publicUrlData.publicUrl
             };
         });
         setImages(publicUrls);
      }
    } catch (e) {
      console.error(e);
      toast.error('Failed to load library');
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    try {
        setUploading(true);
        const file = e.target.files?.[0];
        if (!file) return;

        const fileExt = file.name.split('.').pop();
        const fileName = `${Math.random()}.${fileExt}`;
        const filePath = `${fileName}`;

        const { error: uploadError } = await supabase.storage
            .from('images')
            .upload(filePath, file);

        if (uploadError) {
             // Mock upload success for POC if bucket missing
             if (uploadError.message.includes('Bucket not found') || uploadError.message.includes('not exist')) {
                 toast.warning('Storage Bucket missing - Simulating upload');
                 const mockUrl = URL.createObjectURL(file);
                 setImages(prev => [{ name: file.name, url: mockUrl }, ...prev]);
                 return;
             }
             throw uploadError;
        }

        const { data: publicUrlData } = supabase.storage.from('images').getPublicUrl(filePath);
        
        setImages(prev => [{ name: fileName, url: publicUrlData.publicUrl }, ...prev]);
        toast.success('Image uploaded!');
    } catch (error: unknown) {
        toast.error('Error uploading image: ' + error.message);
    } finally {
        setUploading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-white w-[90vw] h-[80vh] rounded-xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in duration-200">
        
        {/* Header */}
        <div className="h-16 border-b flex items-center justify-between px-6 bg-gray-50">
           <h2 className="text-lg font-bold text-gray-800">Media Library</h2>
           <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 18 18"/></svg>
           </button>
        </div>

        {/* Content */}
        <div className="flex-1 flex overflow-hidden">
            {/* Sidebar (Tabs) */}
            <div className="w-48 bg-gray-50 border-r py-4 hidden md:block">
                <button className="w-full text-left px-4 py-2 bg-white border-l-4 border-purple-600 font-medium text-purple-700 shadow-sm">
                    Media Library
                </button>
                <button className="w-full text-left px-4 py-2 text-gray-600 hover:bg-gray-100 transition">
                    Upload Files
                </button>
            </div>

            {/* Main Area */}
            <div className="flex-1 p-6 overflow-y-auto">
                
                {/* Actions Bar */}
                <div className="mb-6 flex justify-between items-center">
                    <div className="text-sm text-gray-500">
                        Select an image to use in your layout.
                    </div>
                    <div>
                        <input 
                           type="file" 
                           id="file-upload" 
                           className="hidden" 
                           accept="image/*"
                           onChange={handleFileUpload}
                           disabled={uploading}
                        />
                        <label 
                           htmlFor="file-upload"
                           className={`cursor-pointer bg-purple-600 text-white px-4 py-2 rounded hover:bg-purple-700 transition flex items-center gap-2 ${uploading ? 'opacity-50' : ''}`}
                        >
                           {uploading ? (
                               <span>Uploading...</span>
                           ) : (
                               <>
                                 <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/></svg>
                                 Upload Image
                               </>
                           )}
                        </label>
                    </div>
                </div>

                {/* Grid */}
                {loading ? (
                    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                        {[1,2,3,4,5,6].map(i => (
                            <div key={i} className="aspect-square bg-gray-200 animate-pulse rounded-lg"></div>
                        ))}
                    </div>
                ) : (
                    <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                        {images.map((img, idx) => (
                            <div 
                               key={idx} 
                               onClick={() => onSelect(img.url)}
                               className="group relative aspect-square bg-gray-100 rounded-lg border border-gray-200 overflow-hidden cursor-pointer hover:border-purple-500 hover:shadow-md transition"
                            >
                                <img src={img.url} alt={img.name} className="w-full h-full object-cover" />
                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                                    <span className="text-white font-medium text-sm border border-white px-3 py-1 rounded-full">Select</span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>

      </div>
    </div>
  );
};
