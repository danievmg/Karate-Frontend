import React, { createContext, useState, useContext, useEffect, useCallback, useMemo } from 'react';
import { base44, TOKEN_KEY, USER_KEY } from '@/api/base44Client';
import { queryClientInstance } from '@/lib/query-client';

const AuthContext = createContext();

function lerUsuarioSalvo() {
  try {
    return localStorage.getItem(TOKEN_KEY) ? JSON.parse(localStorage.getItem(USER_KEY)) : null;
  } catch {
    return null;
  }
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(lerUsuarioSalvo);

  const guardarUsuario = useCallback((usuario) => {
    localStorage.setItem(USER_KEY, JSON.stringify(usuario));
    setUser(usuario);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    queryClientInstance.clear(); // não deixa dados de um usuário para o próximo
    setUser(null);
  }, []);

  // Recebe a resposta { token, usuario } de qualquer forma de login
  const entrar = useCallback(({ token, usuario }) => {
    queryClientInstance.clear();
    localStorage.setItem(TOKEN_KEY, token);
    guardarUsuario(usuario);
    return usuario;
  }, [guardarUsuario]);

  // Rebusca os dojos e papéis do usuário (ao abrir e depois de criar um dojo, por exemplo)
  const atualizarUsuario = useCallback(async () => {
    if (!localStorage.getItem(TOKEN_KEY)) return;
    try {
      const usuario = await base44.auth.me();
      if (localStorage.getItem(TOKEN_KEY)) guardarUsuario(usuario);
    } catch {
      // 401 já é tratado pelo evento abaixo; sem internet, segue com os dados salvos
    }
  }, [guardarUsuario]);

  useEffect(() => {
    window.addEventListener('karate:sessao-expirada', logout);
    atualizarUsuario();
    return () => window.removeEventListener('karate:sessao-expirada', logout);
  }, [logout, atualizarUsuario]);

  // Mesmas regras do backend (src/permissoes.js). Aqui só servem para esconder botões:
  // quem garante a segurança é a API.
  const valor = useMemo(() => {
    const admin = user?.role === 'admin';
    const dojos = (user?.dojos || []).filter((d) => d.status === 'ACEITO');
    const com = (...papeis) => dojos.filter((d) => papeis.includes(d.papel));
    const pode = (lista) => (dojoId) => admin || lista.some((d) => d.id === dojoId);
    const dojosGestao = com('ADMIN', 'INSTRUTOR');
    const dojosMesa = com('ADMIN', 'INSTRUTOR', 'MESARIO');
    return {
      user, admin, dojos, dojosGestao, dojosMesa,
      ehMestre: pode(com('ADMIN')),
      podeGerir: pode(dojosGestao),
      podePontuar: pode(dojosMesa),
      gereAlgum: admin || dojosGestao.length > 0,
      pontuaAlgum: admin || dojosMesa.length > 0,
      entrar, logout, atualizarUsuario,
    };
  }, [user, entrar, logout, atualizarUsuario]);

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth deve ser usado dentro de um AuthProvider');
  return context;
};
