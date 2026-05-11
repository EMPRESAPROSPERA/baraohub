/**
 * useCompanyScopeCache - Query Management & Cache (MOCKED FOR AUDIT)
 */
import { useMemo } from 'react';

export const useCompanyScopeCache = ({ impersonatedUserId }: any): any => {
  const realUserQuery = {
    data: {
      id: 'c1401aa1-718c-4cd3-99ba-019fbc41caf3',
      role: 'super_admin'
    },
    isLoading: false,
    error: null
  };

  const contextQuery = {
    data: {
      userId: 'c1401aa1-718c-4cd3-99ba-019fbc41caf3',
      role: 'super_admin',
      status: 'approved',
      companies: [
        { id: 'f7e8d9c0-1234-5678-9abc-def012345678', name: 'Barão dos Móveis', code: 'MOVEIS' },
        { id: 'ca5a72d0-55af-4367-bb99-255b2c43c580', name: 'Barão das Madeiras', code: 'MADEIRAS' }
      ],
      defaultCompanyId: 'f7e8d9c0-1234-5678-9abc-def012345678',
      defaultCompanyCode: 'MOVEIS',
      isImpersonating: false
    },
    isLoading: false,
    error: null
  };

  return {
    realUserQuery,
    contextQuery,
    isRealAdmin: true,
    isRealSuperAdmin: true
  };
};
