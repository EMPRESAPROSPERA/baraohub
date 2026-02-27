import React, { Suspense } from 'react';
import { BuilderNode } from '../types';
import { useBuilderStore } from '../store/useBuilderStore';
import { resolveDesignStyles, resolveStyle } from '../utils/style-utils';
import { useDataBinding } from '../hooks/useDataBinding';
import { LazyLoader } from './modules/LazyLoader';
import { sanitizeHTML } from '../../../utils/sanitize';
import { cn } from "@/core/ui/utils";

// Lazy Load Modules for Performance
const ImageModuleRenderer = React.lazy(() => import('./modules/ImageModuleRenderer').then(m => ({ default: m.ImageModuleRenderer })));
const BlurbModuleRenderer = React.lazy(() => import('./modules/BlurbModuleRenderer').then(m => ({ default: m.BlurbModuleRenderer })));
const TestimonialModuleRenderer = React.lazy(() => import('./modules/TestimonialModuleRenderer').then(m => ({ default: m.TestimonialModuleRenderer })));
const SliderModuleRenderer = React.lazy(() => import('./modules/SliderModuleRenderer').then(m => ({ default: m.SliderModuleRenderer })));
const AccordionModuleRenderer = React.lazy(() => import('./modules/AccordionModuleRenderer').then(m => ({ default: m.AccordionModuleRenderer })));
const FormModuleRenderer = React.lazy(() => import('./modules/FormModuleRenderer').then(m => ({ default: m.FormModuleRenderer })));
const VideoModuleRenderer = React.lazy(() => import('./modules/VideoModuleRenderer').then(m => ({ default: m.VideoModuleRenderer })));
const AudioModuleRenderer = React.lazy(() => import('./modules/AudioModuleRenderer').then(m => ({ default: m.AudioModuleRenderer })));
const IconModuleRenderer = React.lazy(() => import('./modules/IconModuleRenderer').then(m => ({ default: m.IconModuleRenderer })));
const CtaModuleRenderer = React.lazy(() => import('./modules/CtaModuleRenderer').then(m => ({ default: m.CtaModuleRenderer })));
const TeamMemberModuleRenderer = React.lazy(() => import('./modules/TeamMemberModuleRenderer').then(m => ({ default: m.TeamMemberModuleRenderer })));
const DividerModuleRenderer = React.lazy(() => import('./modules/DividerModuleRenderer').then(m => ({ default: m.DividerModuleRenderer })));
const TabsModuleRenderer = React.lazy(() => import('./modules/TabsModuleRenderer').then(m => ({ default: m.TabsModuleRenderer })));
const ToggleModuleRenderer = React.lazy(() => import('./modules/ToggleModuleRenderer').then(m => ({ default: m.ToggleModuleRenderer })));
const SocialMediaFollowModuleRenderer = React.lazy(() => import('./modules/SocialMediaFollowModuleRenderer').then(m => ({ default: m.SocialMediaFollowModuleRenderer })));
const CountdownTimerModuleRenderer = React.lazy(() => import('./modules/CountdownTimerModuleRenderer').then(m => ({ default: m.CountdownTimerModuleRenderer })));
const MapModuleRenderer = React.lazy(() => import('./modules/MapModuleRenderer').then(m => ({ default: m.MapModuleRenderer })));
const BarCountersModuleRenderer = React.lazy(() => import('./modules/BarCountersModuleRenderer').then(m => ({ default: m.BarCountersModuleRenderer })));
const CircleCounterModuleRenderer = React.lazy(() => import('./modules/CircleCounterModuleRenderer').then(m => ({ default: m.CircleCounterModuleRenderer })));
const NumberCounterModuleRenderer = React.lazy(() => import('./modules/NumberCounterModuleRenderer').then(m => ({ default: m.NumberCounterModuleRenderer })));
const PricingTableModuleRenderer = React.lazy(() => import('./modules/PricingTableModuleRenderer').then(m => ({ default: m.PricingTableModuleRenderer })));
const BlogModuleRenderer = React.lazy(() => import('./modules/BlogModuleRenderer').then(m => ({ default: m.BlogModuleRenderer })));
const PortfolioModuleRenderer = React.lazy(() => import('./modules/PortfolioModuleRenderer').then(m => ({ default: m.PortfolioModuleRenderer })));
const MenuModuleRenderer = React.lazy(() => import('./modules/MenuModuleRenderer').then(m => ({ default: m.MenuModuleRenderer })));
const LoginModuleRenderer = React.lazy(() => import('./modules/LoginModuleRenderer').then(m => ({ default: m.LoginModuleRenderer })));
const SearchModuleRenderer = React.lazy(() => import('./modules/SearchModuleRenderer').then(m => ({ default: m.SearchModuleRenderer })));
const QueryLoopModule = React.lazy(() => import('./modules/QueryLoopModule').then(m => ({ default: m.QueryLoopModule })));
const ActionButton = React.lazy(() => import('./modules/ActionButton').then(m => ({ default: m.ActionButton })));

interface GenericModuleRendererProps {
  node: BuilderNode;
  isActive?: boolean;
  context?: unknown;
}

export const GenericModuleRenderer: React.FC<GenericModuleRendererProps> = ({ node, isActive, context = {} }) => {
  if (!node) return null;
  const settings = node.settings || {};
  const activeViewport = useBuilderStore((state) => state.activeViewport);

  // Helper wrapper for current viewport
  const resolve = (val: unknown, appendPx: boolean = false) => resolveStyle(val, activeViewport, appendPx);
  const updateModuleSettings = useBuilderStore((state) => state.updateModuleSettings);

  const handleContentBlur = (e: React.FocusEvent<HTMLElement>, key: string) => {
      const newContent = e.currentTarget.innerHTML;
      if (settings[key] !== newContent) {
          updateModuleSettings(node.id, { [key]: newContent });
      }
  };

  const renderModule = () => {
    switch (node.moduleType) {
      case 'image': return <ImageModuleRenderer node={node} />;
      case 'divi/blurb': return <BlurbModuleRenderer node={node} isActive={isActive} />;
      case 'divi/testimonial': return <TestimonialModuleRenderer node={node} isActive={isActive} />;
      case 'divi/slider': return <SliderModuleRenderer node={node} isActive={isActive} />;
      case 'divi/accordion': return <AccordionModuleRenderer node={node} isActive={isActive} />;
      case 'divi/form': return <FormModuleRenderer node={node} isActive={isActive} />;
      case 'divi/video': return <VideoModuleRenderer node={node} isActive={isActive} />;
      case 'divi/audio': return <AudioModuleRenderer node={node} isActive={isActive} />;
      case 'divi/top-icon': return <IconModuleRenderer node={node} isActive={isActive} />;
      case 'divi/cta': return <CtaModuleRenderer node={node} isActive={isActive} />;
      case 'divi/person': return <TeamMemberModuleRenderer node={node} isActive={isActive} />;
      case 'divi/divider': return <DividerModuleRenderer node={node} isActive={isActive} />;
      case 'divi/tabs': return <TabsModuleRenderer node={node} isActive={isActive} />;
      case 'divi/toggle': return <ToggleModuleRenderer node={node} isActive={isActive} />;
      case 'divi/social-media-follow': return <SocialMediaFollowModuleRenderer node={node} isActive={isActive} />;
      case 'divi/countdown-timer': return <CountdownTimerModuleRenderer node={node} isActive={isActive} />;
      case 'divi/map': return <MapModuleRenderer node={node} isActive={isActive} />;
      case 'divi/bar-counters': return <BarCountersModuleRenderer node={node} isActive={isActive} />;
      case 'divi/circle-counter': return <CircleCounterModuleRenderer node={node} isActive={isActive} />;
      case 'divi/number-counter': return <NumberCounterModuleRenderer node={node} isActive={isActive} />;
      case 'divi/pricing-tables': return <PricingTableModuleRenderer node={node} isActive={isActive} />;
      case 'divi/blog': return <BlogModuleRenderer node={node} isActive={isActive} />;
      case 'divi/portfolio': return <PortfolioModuleRenderer node={node} isActive={isActive} />;
      case 'divi/menu': return <MenuModuleRenderer node={node} isActive={isActive} />;
      case 'divi/login': return <LoginModuleRenderer node={node} isActive={isActive} />;
      case 'divi/search': return <SearchModuleRenderer node={node} isActive={isActive} />;
      case 'action-button': return <ActionButton label={node.settings.label} workflowId={node.settings.workflowId} settings={node.settings} />;
      case 'QueryLoop': return <QueryLoopModule node={node} activeViewport={activeViewport} />;
      default: return null;
    }
  };

  // Centralized Design Styles (Spacing, Border, Shadow, Sizing, Alignment)
  
  // Global Preset Logic
  const presets = useBuilderStore((state) => state.presets);
  let effectiveSettings = settings;

  if (node.globalPresetId) {
      const preset = presets.find((p: unknown) => p.id === node.globalPresetId);
      if (preset && preset.settings) {
          // Preset takes precedence or merges
          effectiveSettings = { ...settings, ...preset.settings };
      }
  }

  const designStyles = resolveDesignStyles(effectiveSettings, activeViewport);

  // Fallback / Text Module
  if (!renderModule()) {
      const TextComponent = (settings.tag as unknown) || 'div';
      
      // Interpolate variables (simple version)
      // Interpolate variables using DataBinding Service (ACF Style)
      const rawContent = settings.content || settings.text || 'Enter text here...';
      // Use the hook to asynchronously resolve {{tags}}
      const content = useDataBinding(rawContent, context);
      // Note: For now we pass empty context. In Phase 17 QueryLoop, we will pass { product: currentItem }
    
      return (
        <TextComponent 
          className={cn(
            "w-full relative transition-all duration-500",
            isActive ? "ring-0 shadow-[0_0_20px_rgba(164,140,240,0.3)] !border-primary/50 backdrop-blur-[2px] z-10 scale-[1.002]" : "ring-0"
          )}
          style={{
             color: resolve(settings.textColor) || '#000000',
             backgroundColor: resolve(settings.backgroundColor),
             borderRadius: resolve(settings.borderRadius) ? `${resolve(settings.borderRadius)}px` : undefined,
             minHeight: '20px',
             outline: isActive ? '1px dashed hsl(var(--primary) / 0.5)' : undefined,
             ...designStyles
          }}
        >
          {/* Content Renderer with Inline Edit Support */}
          <div 
             dangerouslySetInnerHTML={{ __html: sanitizeHTML(content) }}
             contentEditable={isActive}
             suppressContentEditableWarning={true}
             onBlur={(e) => handleContentBlur(e, settings.text ? 'text' : 'content')}
             className="outline-none"
          />
        </TextComponent>
      );
  }

  // Wrap module in LazyLoader
  return (
      <LazyLoader height="auto">
         {renderModule()}
      </LazyLoader>
  );
};
