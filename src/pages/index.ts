/**
 * Barrel de páginas principais.
 * Reexporta cada página individualmente e mantém um default legacy.
 */

// Public Pages
export { default as Index } from './Index';
export { default as Auth } from './Auth';
export { default as Login } from './Login';
export { default as ResetPassword } from './ResetPassword';
export { default as NotFound } from './NotFound';

// Protected Pages
export { default as Dashboard } from './Dashboard';
export { default as Marketing } from './Marketing';
export { default as Comercial } from './ComercialNew';
export { default as ComercialNew } from './ComercialNew';
export { default as ConfiguracoesComercial } from './ConfiguracoesComercial';
export { default as Financeiro } from './Financeiro';
export { default as Estoque } from './Estoque';
export { default as Producao } from './Producao';
export { default as Fornecedores } from './Fornecedores';
export { default as RH } from './RH';
export { default as Logistica } from './Logistica';
export { default as Relatorios } from './Relatorios';
export { default as Configuracoes } from './Configuracoes';
export { default as Precificacao } from './Precificacao';
export { default as PrecificacaoMoveis } from './PrecificacaoMoveis';
export { default as GestaoInterna } from './GestaoInterna';

// Pages Map (Core System)
export { default } from './pages.map';
