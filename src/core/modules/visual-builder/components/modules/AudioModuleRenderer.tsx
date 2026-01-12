import React from 'react';
import { ModuleProps } from '../../types';
import { Music, Play, Pause } from 'lucide-react';

export const AudioModuleRenderer: React.FC<ModuleProps> = ({ node, isActive }) => {
  const content = node?.settings || {};
  const style = content.style || {};
  const {
      audioSrc,
      title = 'Audio Track',
      artist = 'Unknown Artist',
      coverImage,
      backgroundColor = '#333'
  } = content;

  const [isPlaying, setIsPlaying] = React.useState(false);
  const audioRef = React.useRef<HTMLAudioElement>(null);

  const togglePlay = () => {
      if (!audioRef.current) return;
      if (isPlaying) {
          audioRef.current.pause();
      } else {
          audioRef.current.play();
      }
      setIsPlaying(!isPlaying);
  };

  const handleEnded = () => setIsPlaying(false);

  return (
    <div 
        style={{ ...style, backgroundColor }} 
        className="w-full rounded-lg shadow-md overflow-hidden flex items-center p-4 gap-4 text-white"
    >
        {/* Simple Cover Art */}
        <div className="w-16 h-16 rounded bg-gray-600 shrink-0 flex items-center justify-center overflow-hidden">
            {coverImage ? (
                <img src={coverImage} alt="Cover" className="w-full h-full object-cover" />
            ) : (
                <Music className="w-8 h-8 opacity-50" />
            )}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
            <h4 className="font-bold text-lg truncate">{title}</h4>
            <p className="text-sm opacity-80 truncate">{artist}</p>
        </div>

        {/* Controls */}
        <button 
            onClick={togglePlay}
            className="w-12 h-12 rounded-full bg-white text-black flex items-center justify-center hover:scale-105 transition-transform"
        >
            {isPlaying ? <Pause className="fill-current" /> : <Play className="fill-current ml-1" />}
        </button>

        {audioSrc && (
            <audio 
                ref={audioRef} 
                src={audioSrc} 
                onEnded={handleEnded}
                className="hidden"
            />
        )}
    </div>
  );
};
