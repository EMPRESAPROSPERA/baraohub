// @ts-nocheck
import React from 'react';
import { ModularLayout } from '@/core/ui/Layout/ModularLayout';
import ClientesMoveisPanel from '../components/ClientesMoveisPanel';

const ClientesMoveis: React.FC = () => {
  return (
    <ModularLayout>
      <div className="h-[calc(100vh-7rem)] bg-background mx-4 mb-4 rounded-2xl overflow-hidden flex flex-col shadow-lg border border-border">
        <ClientesMoveisPanel />
      </div>
    </ModularLayout>
  );
};

export default ClientesMoveis;
