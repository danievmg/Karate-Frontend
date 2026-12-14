import { lazy } from 'react';
import Layout from './Layout.jsx';

// Cada tela é baixada só quando é aberta: o primeiro acesso fica bem mais leve.
// "acesso": quem abre a tela (sem ele, qualquer pessoa logada).
export const PAGES = {
  Dashboard: { Page: lazy(() => import('./pages/Dashboard')) },
  Atletas: { Page: lazy(() => import('./pages/Atletas')) },
  AtletaDetalhes: { Page: lazy(() => import('./pages/AtletaDetalhes')) },
  Pontuacoes: { Page: lazy(() => import('./pages/Pontuacoes')) },
  Comparar: { Page: lazy(() => import('./pages/Comparar')) },
  Presenca: { Page: lazy(() => import('./pages/Presenca')), acesso: (auth) => auth.pontuaAlgum },
  LiveKumite: { Page: lazy(() => import('./pages/LiveKumite')) },
  Eventos: { Page: lazy(() => import('./pages/Eventos')) },
  Dojos: { Page: lazy(() => import('./pages/Dojos')) },
  Vinculos: { Page: lazy(() => import('./pages/Vinculos')) },
  Usuarios: { Page: lazy(() => import('./pages/Usuarios')), acesso: (auth) => auth.admin },
};

export const pagesConfig = { mainPage: 'Dashboard', Pages: PAGES, Layout };
