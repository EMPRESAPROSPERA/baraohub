import React from 'react';
import { BuilderNode } from '../../types';
import { useBuilderStore } from '../../store/useBuilderStore';
import { resolveDesignStyles, resolveStyle } from '../../utils/style-utils';

interface BlogModuleRendererProps {
  node: BuilderNode;
  isActive?: boolean;
}

export const BlogModuleRenderer: React.FC<BlogModuleRendererProps> = ({ node, isActive }) => {
  const settings = node.settings || {};
  const activeViewport = useBuilderStore((state) => state.activeViewport);
  const resolve = (val: unknown, appendPx: boolean = false) => resolveStyle(val, activeViewport, appendPx);

  const designStyles = resolveDesignStyles(settings, activeViewport);

  // Mock Blog Posts
  const posts = [
      { id: 1, title: 'The Future of Web Design', date: 'Oct 24, 2023', excerpt: 'Web design is evolving rapidly with AI...' },
      { id: 2, title: '10 Tips for SEO', date: 'Oct 20, 2023', excerpt: 'Ranking high on Google requires strategy...' },
      { id: 3, title: 'Why Divi is Awesome', date: 'Oct 15, 2023', excerpt: 'The visual builder changes everything...' },
  ];

  return (
    <div className={`w-full ${isActive ? 'ring-2 ring-blue-500/50' : ''}`} style={designStyles}>
        <div className={`grid gap-8 ${settings.layout === 'fullwidth' ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-3'}`}>
            {posts.map(post => (
                <article key={post.id} className="bg-white border border-gray-100 shadow-sm rounded-sm overflow-hidden">
                    <div className="h-48 bg-gray-200 w-full"></div> {/* Placeholder Image */}
                    <div className="p-6">
                        <h3 className="text-xl font-bold mb-2 text-[#333] hover:text-[#2ea3f2] cursor-pointer transition-colors">{post.title}</h3>
                        <p className="text-xs text-gray-500 mb-4">{post.date}</p>
                        <p className="text-sm text-gray-600 leading-relaxed mb-4">{post.excerpt}</p>
                        <a href="#" className="text-[#2ea3f2] text-sm font-bold uppercase tracking-wider">Read More</a>
                    </div>
                </article>
            ))}
        </div>
    </div>
  );
};
