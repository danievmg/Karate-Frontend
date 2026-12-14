import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import { Lock } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import AuthCard, { BotaoPrincipal, Campo, linkStyle } from '@/components/auth/AuthCard';
import ConfirmarEmail from '@/components/auth/ConfirmarEmail';
import GoogleButton from '@/components/auth/GoogleButton';

export default function Login() {
  const { entrar } = useAuth();
  const { state } = useLocation();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [confirmar, setConfirmar] = useState(null);

  const handleLogin = async (e) => {
    e.preventDefault();
    setCarregando(true);
    try {
      const usuario = entrar(await base44.auth.login({ email, senha }));
      toast.success(`Bem-vindo, ${usuario.nome}!`);
    } catch (erro) {
      setCarregando(false);
      toast.error(erro.message);
      if (erro.dados?.verificar) setConfirmar(erro.dados.email);
    }
  };

  if (confirmar) return <ConfirmarEmail email={confirmar} onVoltar={() => setConfirmar(null)} />;

  return (
    <AuthCard icone={Lock} titulo="Entrar" subtitulo="Dojo Performance Hub">
      <GoogleButton />
      <form onSubmit={handleLogin}>
        <Campo label="E-mail" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="sensei@iftm.edu.br" />
        <Campo label="Senha" type="password" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} placeholder="••••••••" />
        <div className="text-right -mt-1 mb-3">
          <Link to="/recuperar-senha" className={linkStyle}>Esqueci a senha</Link>
        </div>
        <BotaoPrincipal carregando={carregando}>Entrar no Sistema</BotaoPrincipal>
      </form>
      <div className="mt-6 text-center">
        <Link to="/cadastro" state={state} className={linkStyle}>Primeiro acesso? Crie sua conta</Link>
      </div>
    </AuthCard>
  );
}
