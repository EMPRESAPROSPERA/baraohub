import React from 'react';
import { ModuleProps } from '../../types';

export const VideoModuleRenderer: React.FC<ModuleProps> = ({ node, isActive }) => {
  const content = node?.settings || {};
  const style = content.style || {};
  const videoSrc = content.src || 'https://www.youtube.com/embed/dQw4w9WgXcQ';
  const isYoutube = videoSrc.includes('youtube.com') || videoSrc.includes('youtu.be');
  const isVimeo = videoSrc.includes('vimeo.com');

  const containerStyle: React.CSSProperties = {
    ...style,
    position: 'relative',
    width: '100%',
    paddingBottom: isYoutube || isVimeo ? '56.25%' : 'auto', // 16:9 Aspect Ratio
    height: isYoutube || isVimeo ? 0 : 'auto',
    backgroundColor: '#000',
    borderRadius: style?.borderRadius || '8px',
    overflow: 'hidden',
  };

  const iframeStyle: React.CSSProperties = {
    position: isYoutube || isVimeo ? 'absolute' : 'static',
    top: 0,
    left: 0,
    width: '100%',
    height: isYoutube || isVimeo ? '100%' : 'auto',
    border: 0,
  };

  if (!videoSrc) {
    return (
      <div style={{ ...containerStyle, height: '200px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
        No Video Source
      </div>
    );
  }

  let embedSrc = videoSrc;
  if (isYoutube && !videoSrc.includes('embed')) {
      // Basic conversion logic
      const videoId = videoSrc.split('v=')[1]?.split('&')[0];
      if (videoId) embedSrc = `https://www.youtube.com/embed/${videoId}`;
  }

  return (
    <div style={containerStyle} className="shadow-lg group">
      {(isYoutube || isVimeo) ? (
        <iframe
          src={embedSrc}
          style={iframeStyle}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          title="Video Module"
          className="pointer-events-none group-hover:pointer-events-auto transition-all" // Prevent capturing click during drag unless hovered intentionally
        />
      ) : (
        <video src={videoSrc} controls style={{ width: '100%', height: 'auto', display: 'block' }} />
      )}
      
      {/* Overlay for drag handling in builder */}
      {isActive && (
          <div className="absolute inset-0 z-10 bg-transparent hover:bg-black/10 transition-colors pointer-events-none border-2 border-transparent hover:border-blue-500" />
      )}
    </div>
  );
};
