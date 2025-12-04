/**
 * CRM Page - Página principal do CRM
 */

import { CRMKanban } from '../components/kanban/CRMKanban';

const CRMPage = () => {
  return (
    <div className="h-full w-full">
      <CRMKanban />
    </div>
  );
};

export default CRMPage;
