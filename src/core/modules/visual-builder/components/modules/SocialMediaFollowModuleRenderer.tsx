import React from 'react';
import { BuilderNode } from '../../types';
import { useBuilderStore } from '../../store/useBuilderStore';
import { resolveStyle, resolveDesignStyles } from '../../utils/style-utils';
import { Facebook, Twitter, Instagram, Linkedin, Youtube, Github } from 'lucide-react';

interface SocialMediaFollowModuleRendererProps {
  node: BuilderNode;
  isActive?: boolean;
}

const SOCIAL_ICONS: any = {
    facebook: Facebook,
    twitter: Twitter,
    instagram: Instagram,
    linkedin: Linkedin,
    youtube: Youtube,
    github: Github,
};

const SOCIAL_COLORS: any = {
    facebook: '#3b5998',
    twitter: '#1da1f2',
    instagram: '#e4405f',
    linkedin: '#0077b5',
    youtube: '#ff0000',
    github: '#333333',
};

export const SocialMediaFollowModuleRenderer: React.FC<SocialMediaFollowModuleRendererProps> = ({ node, isActive }) => {
  const settings = node.settings || {};
  const activeViewport = useBuilderStore((state) => state.activeViewport);
  const resolve = (val: any, appendPx: boolean = false) => resolveStyle(val, activeViewport, appendPx);

  // Default to these networks if none settings
  const networks = settings.networks || [
      { id: '1', network: 'facebook', url: '#' },
      { id: '2', network: 'twitter', url: '#' },
  ];

  const designStyles = resolveDesignStyles(settings, activeViewport);

  return (
    <div 
      className={`w-full flex flex-wrap gap-2 ${isActive ? 'ring-2 ring-blue-500/50' : ''}`} 
      style={{
          justifyContent: settings.alignment === 'center' ? 'center' : (settings.alignment === 'right' ? 'flex-end' : 'flex-start'),
          ...designStyles
      }}
    >
        {networks.map((net: any) => {
            const Icon = SOCIAL_ICONS[net.network] || Facebook;
            const bg = SOCIAL_COLORS[net.network] || '#999';
            return (
                <a 
                   key={net.id}
                   href={net.url}
                   className="flex items-center justify-center w-8 h-8 rounded text-white transition-opacity hover:opacity-80"
                   style={{
                       backgroundColor: bg,
                       borderRadius: settings.shape === 'circle' ? '50%' : '4px',
                   }}
                >
                    <Icon size={16} fill="currentColor" strokeWidth={0} />
                </a>
            );
        })}
    </div>
  );
};
