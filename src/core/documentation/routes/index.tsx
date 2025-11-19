/**
 * Rotas - Módulo de Documentação
 */

import { RouteObject } from 'react-router-dom';
import { WikiHomePage } from '../pages/WikiHomePage';
import { WikiDocumentPage } from '../pages/WikiDocumentPage';

export const documentationRoutes: RouteObject[] = [
  {
    path: '/configuracoes/wiki',
    element: <WikiHomePage />,
  },
  {
    path: '/configuracoes/wiki/:docId',
    element: <WikiDocumentPage />,
  },
];



























