import React from 'react';
import { BuilderNode } from '../../types';
import { useBuilderStore } from '../../store/useBuilderStore';
import { resolveDesignStyles, resolveStyle } from '../../utils/style-utils';

interface LoginModuleRendererProps {
  node: BuilderNode;
  isActive?: boolean;
}

export const LoginModuleRenderer: React.FC<LoginModuleRendererProps> = ({ node, isActive }) => {
  const settings = node.settings || {};
  const activeViewport = useBuilderStore((state) => state.activeViewport);
  const resolve = (val: unknown, appendPx: boolean = false) => resolveStyle(val, activeViewport, appendPx);

  const designStyles = resolveDesignStyles(settings, activeViewport);

  return (
    <div className={`w-full max-w-md mx-auto p-8 bg-gray-50 border border-gray-200 rounded ${isActive ? 'ring-2 ring-blue-500/50' : ''}`} style={designStyles}>
        <h2 className="text-2xl font-bold mb-6 text-center text-[#333]">{settings.title || 'Login'}</h2>
        <form className="space-y-4">
            <div>
                <label className="block text-sm font-bold text-gray-600 mb-1">Username</label>
                <input type="text" className="w-full p-3 border border-gray-300 rounded focus:border-[#2ea3f2] outline-none" placeholder="Username" />
            </div>
            <div>
                <label className="block text-sm font-bold text-gray-600 mb-1">Password</label>
                <input type="password" className="w-full p-3 border border-gray-300 rounded focus:border-[#2ea3f2] outline-none" placeholder="Password" />
            </div>
            <button 
                type="button" // Prevent submit in builder
                className="w-full py-3 bg-[#2ea3f2] text-white font-bold uppercase tracking-wider rounded transition-opacity hover:opacity-90"
                style={{ backgroundColor: resolve(settings.buttonColor) }}
            >
                Login
            </button>
            <div className="flex justify-between text-xs text-gray-500 mt-4">
                <a href="#" className="hover:text-[#2ea3f2]">Forgot Password?</a>
            </div>
        </form>
    </div>
  );
};
