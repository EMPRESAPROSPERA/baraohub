import React from 'react';
import { HybridLiveView } from '../components/HybridLiveView';

interface AppProps {
  conversationId: string;
  instanceName: string;
}

function App({ conversationId, instanceName }: AppProps) {
  return (
    <div className="h-screen flex flex-col">
      <HybridLiveView 
        conversationId={conversationId} 
        instanceName={instanceName} 
      />
    </div>
  );
}

export default App;

/**
 * Exemplo de uso com dados reais:
 * 
 * <App 
 *   conversationId="5521999999999@s.whatsapp.net"
 *   instanceName="ANNAMP"
 * />
 */
