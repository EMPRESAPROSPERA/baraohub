import React from 'react';
import { ModuleProps } from '../../types';
import { Facebook, Twitter, Linkedin, Instagram } from 'lucide-react';

export const TeamMemberModuleRenderer: React.FC<ModuleProps> = ({ node, isActive }) => {
  const content = node?.settings || {};
  const style = content.style || {};
  const {
      name = 'John Doe',
      position = 'CEO',
      bio = 'Passionate about building great things.',
      imageUrl,
      facebookUrl,
      twitterUrl,
      linkedinUrl,
      instagramUrl,
      iconColor = '#666',
      alignment = 'center'
  } = content;

  const containerStyle: React.CSSProperties = {
      ...style,
      display: 'flex',
      flexDirection: 'column',
      alignItems: alignment === 'left' ? 'flex-start' : alignment === 'right' ? 'flex-end' : 'center',
      textAlign: alignment as any,
      padding: '20px',
      backgroundColor: '#fff',
      borderRadius: '8px',
  };

  return (
    <div style={containerStyle} className="team-member-module shadow-sm hover:shadow-lg transition-shadow">
        {/* Image Area */}
        <div className="mb-4 w-full flex justify-center">
            <div className="w-48 h-48 rounded-full overflow-hidden bg-gray-200 border-4 border-white shadow-sm">
                {imageUrl ? (
                    <img src={imageUrl} alt={name} className="w-full h-full object-cover" />
                ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-400 text-4xl font-bold">
                        {name.charAt(0)}
                    </div>
                )}
            </div>
        </div>

        {/* Info Area */}
        <div className="mb-4">
            <h3 className="text-xl font-bold text-gray-900">{name}</h3>
            <p className="text-sm font-medium text-purple-600 uppercase tracking-wide mt-1">{position}</p>
        </div>

        {/* Bio */}
        <div className="text-gray-600 mb-6 prose-sm">
            {bio}
        </div>

        {/* Social Icons */}
        <div className="flex gap-4 mt-auto">
            {facebookUrl && <a href={facebookUrl} className="hover:opacity-75 transition-opacity" style={{ color: iconColor }}><Facebook size={18} /></a>}
            {twitterUrl && <a href={twitterUrl} className="hover:opacity-75 transition-opacity" style={{ color: iconColor }}><Twitter size={18} /></a>}
            {linkedinUrl && <a href={linkedinUrl} className="hover:opacity-75 transition-opacity" style={{ color: iconColor }}><Linkedin size={18} /></a>}
            {instagramUrl && <a href={instagramUrl} className="hover:opacity-75 transition-opacity" style={{ color: iconColor }}><Instagram size={18} /></a>}
        </div>
    </div>
  );
};
