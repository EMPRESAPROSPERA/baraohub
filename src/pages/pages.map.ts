import Index from './Index.tsx';
import Auth from './Auth.tsx';
import Login from './Login.tsx';
import ResetPassword from './ResetPassword.tsx';
import NotFound from './NotFound.tsx';
import Dashboard from './Dashboard.tsx';
import Marketing from './Marketing.tsx';
import ComercialNew from './ComercialNew.tsx';
import ConfiguracoesComercial from './ConfiguracoesComercial.tsx';
import Financeiro from './Financeiro.tsx';
import Estoque from './Estoque.tsx';
import Producao from './Producao.tsx';
import Fornecedores from './Fornecedores.tsx';
import RH from './RH.tsx';
import Logistica from './Logistica.tsx';
import Relatorios from './Relatorios.tsx';
import Configuracoes from './Configuracoes.tsx';
import GestaoInterna from './GestaoInterna.tsx';

const pages = {
  Index,
  Auth,
  Login,
  ResetPassword,
  NotFound,
  Dashboard,
  Marketing,
  Comercial: ComercialNew,
  ComercialNew,
  ConfiguracoesComercial,
  Financeiro,
  Estoque,
  Producao,
  Fornecedores,
  RH,
  Logistica,
  Relatorios,
  Configuracoes,
  GestaoInterna
};

export type PagesMap = typeof pages;

export default pages;
