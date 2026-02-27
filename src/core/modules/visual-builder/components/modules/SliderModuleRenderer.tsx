import React, { useCallback, useEffect, useState } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import { BuilderNode } from '../../types';
import { useBuilderStore } from '../../store/useBuilderStore';
import { resolveDesignStyles, resolveStyle } from '../../utils/style-utils';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface SliderModuleRendererProps {
  node: BuilderNode;
  isActive?: boolean;
}

export const SliderModuleRenderer: React.FC<SliderModuleRendererProps> = ({ node, isActive }) => {
  const settings = node.settings || {};
  const activeViewport = useBuilderStore((state) => state.activeViewport);
  const resolve = (val: unknown, appendPx: boolean = false) => resolveStyle(val, activeViewport, appendPx);

  const [emblaRef, emblaApi] = useEmblaCarousel({ 
    loop: true,
    watchDrag: !isActive, // Control dragging based on active state
  });

  const [prevBtnEnabled, setPrevBtnEnabled] = useState(false);
  const [nextBtnEnabled, setNextBtnEnabled] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const scrollPrev = useCallback(() => emblaApi && emblaApi.scrollPrev(), [emblaApi]);
  const scrollNext = useCallback(() => emblaApi && emblaApi.scrollNext(), [emblaApi]);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
    setPrevBtnEnabled(emblaApi.canScrollPrev());
    setNextBtnEnabled(emblaApi.canScrollNext());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    emblaApi.on('select', onSelect);
    emblaApi.on('reInit', onSelect);
  }, [emblaApi, onSelect]);

  const slides = settings.slides || [
    { 
        id: '1', 
        title: 'Your Stunning Header', 
        content: '<p>Edit this text to describe what you do.</p>',
        buttonText: 'Learn More',
        backgroundColor: '#2ea3f2'
    },
    { 
        id: '2', 
        title: 'Second Remarkable Slide', 
        content: '<p>A different message for your visitors.</p>',
        buttonText: 'Get Started',
        backgroundColor: '#81d742'
    }
  ];

  const designStyles = resolveDesignStyles(settings, activeViewport);

  return (
    <div className={`relative group/slider overflow-hidden ${isActive ? 'ring-2 ring-blue-500/50' : ''}`} style={designStyles}>
      <div className="embla" ref={emblaRef}>
        <div className="embla__container flex">
          {slides.map((slide: unknown, index: number) => (
            <div key={slide.id || index} className="embla__slide flex-[0_0_100%] min-w-0 relative">
               <div 
                 className="h-[500px] flex items-center justify-center text-white px-10 relative overflow-hidden"
                 style={{ 
                    backgroundColor: slide.backgroundColor || '#333',
                    backgroundImage: slide.backgroundImage ? `url(${slide.backgroundImage})` : undefined,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center'
                 }}
               >
                  {/* Overlay for better readability */}
                  {slide.backgroundImage && (
                      <div className="absolute inset-0 bg-black/30" />
                  )}

                  <div className={`relative z-10 max-w-2xl text-center transform transition-all duration-700 ${selectedIndex === index ? 'translate-y-0 opacity-100 scale-100' : 'translate-y-10 opacity-0 scale-95'}`}>
                      <h2 className="text-4xl md:text-5xl font-bold mb-4 drop-shadow-lg">
                          {slide.title}
                      </h2>
                      <div 
                        className="text-lg md:text-xl mb-8 opacity-90 drop-shadow-md prose prose-invert max-w-none"
                        dangerouslySetInnerHTML={{ __html: slide.content }}
                      />
                      {slide.buttonText && (
                          <button className="bg-white text-gray-900 px-8 py-3 rounded-full font-bold hover:bg-gray-100 transition-colors shadow-xl">
                              {slide.buttonText}
                          </button>
                      )}
                  </div>
               </div>
            </div>
          ))}
        </div>
      </div>

      {/* Navigation Arrows */}
      <button 
        onClick={scrollPrev}
        className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/20 hover:bg-black/40 text-white flex items-center justify-center transition-all opacity-0 group-hover/slider:opacity-100 backdrop-blur-sm"
      >
        <ChevronLeft size={24} />
      </button>
      <button 
        onClick={scrollNext}
        className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/20 hover:bg-black/40 text-white flex items-center justify-center transition-all opacity-0 group-hover/slider:opacity-100 backdrop-blur-sm"
      >
        <ChevronRight size={24} />
      </button>

      {/* Dots Integration */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-2">
          {slides.map((_: unknown, index: number) => (
              <button 
                key={index}
                onClick={() => emblaApi?.scrollTo(index)}
                className={`w-2.5 h-2.5 rounded-full transition-all ${selectedIndex === index ? 'bg-white w-6' : 'bg-white/40 hover:bg-white/60'}`}
              />
          ))}
      </div>
    </div>
  );
};
