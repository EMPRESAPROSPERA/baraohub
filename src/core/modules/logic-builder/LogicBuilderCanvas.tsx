import React, { useEffect, useRef } from 'react';
import LogicFlow from '@logicflow/core';
// import { Extension } from '@logicflow/extension';
import '@logicflow/core/dist/index.css';
import '@logicflow/extension/lib/style/index.css';

// Custom Nodes Registration
import { registerCustomNodes } from './nodes/register';

interface LogicBuilderCanvasProps {
  initialData?: unknown;
  onChange?: (data: unknown) => void;
}

export const LogicBuilderCanvas: React.FC<LogicBuilderCanvasProps> = ({ initialData, onChange }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const lfRef = useRef<LogicFlow | null>(null);

  useEffect(() => {
    if (!containerRef.current || lfRef.current) return;

    const lf = new LogicFlow({
      container: containerRef.current,
      grid: true,
      keyboard: {
        enabled: true,
      },
    });

    // Register Custom Nodes (Estoque, Financeiro, Etc)
    registerCustomNodes(lf);

    lf.render(initialData || {});

    lf.on('history:change', () => {
      const data = lf.getGraphData();
      onChange?.(data);
    });

    lfRef.current = lf;

    return () => {
      // Cleanup if necessary
    };
  }, []);

  return (
    <div className="w-full h-full border border-gray-200 rounded-lg overflow-hidden">
      <div ref={containerRef} className="w-full h-[600px] bg-white" />
    </div>
  );
};
