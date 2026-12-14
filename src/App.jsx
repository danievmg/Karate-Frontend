import { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Route, Routes, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/sonner';
import { queryClientInstance } from '@/lib/query-client';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import { pagesConfig } from './pages.config';
import PageNotFound from './lib/PageNotFound';

const Login = lazy(() => import('./pages/Login'));
const Cadastro = lazy(() => import('./pages/Cadastro'));
const RecuperarSenha = lazy(() => import('./pages/RecuperarSenha'));

const { Pages, Layout, mainPage } = pagesConfig;

const Carregando = () => (
  <div className="min-h-[60vh] flex items-center justify-center font-black uppercase italic animate-pulse">Carregando...</div>
);

function AcessoRestrito() {
  const navigate = useNavigate();
  return (
    <div className="flex min-h-[80vh] items-center justify-center p-4">
      <div className="w-full max-w-md bg-white border-[4px] border-black p-8 text-center shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
        <h1 className="text-3xl font-black uppercase text-[#D32F2F] tracking-tighter">Acesso Restrito</h1>
        <p className="mt-2 font-bold uppercase text-slate-600 text-xs">Sua conta não tem permissão para ver esta tela.</p>
        <button
          onClick={() => navigate('/')}
          className="mt-6 w-full border-[3px] border-black bg-white py-3 font-black uppercase text-sm shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:bg-slate-100"
        >
          Ir para o início
        </button>
      </div>
    </div>
  );
}

function Privada({ nome }) {
  const auth = useAuth();
  const { pathname, search } = useLocation();
  if (!auth.user) return <Navigate to="/login" replace state={{ voltar: pathname + search }} />;
  const { Page, acesso } = Pages[nome];
  return (
    <Layout currentPageName={nome}>
      <Suspense fallback={<Carregando />}>
        {acesso && !acesso(auth) ? <AcessoRestrito /> : <Page />}
      </Suspense>
    </Layout>
  );
}

// Login e cadastro: quem já entrou vai direto para onde queria ir
function Publica({ children }) {
  const { user } = useAuth();
  const { state } = useLocation();
  if (user) return <Navigate to={state?.voltar || '/'} replace />;
  return <Suspense fallback={<Carregando />}>{children}</Suspense>;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClientInstance}>
      <AuthProvider>
        <Router>
          <Routes>
            <Route path="/login" element={<Publica><Login /></Publica>} />
            <Route path="/cadastro" element={<Publica><Cadastro /></Publica>} />
            <Route path="/recuperar-senha" element={<Publica><RecuperarSenha /></Publica>} />
            <Route path="/" element={<Privada nome={mainPage} />} />
            {Object.keys(Pages).map((nome) => (
              <Route key={nome} path={`/${nome}`} element={<Privada nome={nome} />} />
            ))}
            <Route path="*" element={<PageNotFound />} />
          </Routes>
        </Router>
      </AuthProvider>
      <Toaster />
    </QueryClientProvider>
  );
}
