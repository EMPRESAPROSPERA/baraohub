// @ts-nocheck
import { StandardPage } from '@/core/modules/page-system';
import { ApiKeysManager } from '../components/ApiKeysManager';
import { Key } from 'lucide-react';

export default function ApiKeysPage() {
  return (
    <StandardPage
      variant="settings"
      header={{
        title: 'Chaves API',
        description: 'Gerencie chaves de acesso para integrações externas',
        icon: Key
      }}
    >
      <ApiKeysManager />
    </StandardPage>
  );
}











