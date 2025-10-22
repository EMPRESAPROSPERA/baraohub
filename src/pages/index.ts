/**
 * Barrel de páginas principais.
 * Reexporta cada página individualmente e mantém um default legacy.
 */

export { default as Index } from './Index.tsx';
export { default as Auth } from './Auth.tsx';
export { default as Login } from './Login.tsx';
export { default as ResetPassword } from './ResetPassword.tsx';
export { default as NotFound } from './NotFound.tsx';
export { default as Dashboard } from './Dashboard.tsx';
export { default as Marketing } from './Marketing.tsx';
export { default as Comercial } from './ComercialNew.tsx';
export { default as ComercialNew } from './ComercialNew.tsx';
export { default as ConfiguracoesComercial } from './ConfiguracoesComercial.tsx';
export { default as Financeiro } from './Financeiro.tsx';
export { default as Estoque } from './Estoque.tsx';
export { default as Producao } from './Producao.tsx';
export { default as Fornecedores } from './Fornecedores.tsx';
export { default as RH } from './RH.tsx';
export { default as Logistica } from './Logistica.tsx';
export { default as Relatorios } from './Relatorios.tsx';
export { default as Configuracoes } from './Configuracoes.tsx';
export { default as GestaoInterna } from './GestaoInterna.tsx';

export { default } from './pages.map';
