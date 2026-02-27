import { Alert, AlertDescription, AlertTitle } from '@/core/ui/library/alert';
import { Link } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';

export const DofRequiredAlert = () => (
  <Alert className="border-amber-500 bg-amber-50 dark:border-amber-700 dark:bg-amber-950/30">
    <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
    <AlertTitle className="text-amber-800 dark:text-amber-300">DOF Obrigatório</AlertTitle>
    <AlertDescription className="text-amber-700 dark:text-amber-200">
      Este produto requer DOF. Se o lote não existe, solicite a criação em{' '}
      <Link to="/operacional/estoque/dof" className="font-medium underline hover:opacity-80">
        Gerenciamento de DOF
      </Link>
      .
    </AlertDescription>
  </Alert>
);
