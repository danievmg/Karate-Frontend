import React, { useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { UserPlus } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import AuthCard, { BotaoPrincipal, Campo, linkStyle } from '@/components/auth/AuthCard';
import ConfirmarEmail from '@/components/auth/ConfirmarEmail';
import GoogleButton from '@/components/auth/GoogleButton';

export default function Cadastro() {
  const [params] = useSearchParams(); // o convite por e-mail traz ?email=
  const { state } = useLocation();
  const [form, setForm] = useState({ nome: '', email: params.get('email') || '', senha: '' });
  const [carregando, setCarregando] = useState(false);
  const [confirmar, setConfirmar] = useState(null);
  const campo = (nome) => ({ value: form[nome], onChange: (e) => setForm({ ...form, [nome]: e.target.value }) });

  const handleCadastro = async (e) => {
    e.preventDefault();
    setCarregando(true);
    try {
      const r = await base44.auth.cadastro(form);
      toast.success(r.message);
      setConfirmar(r.email);
    } catch (erro) {
      toast.error(erro.message);
    } finally {
      setCarregando(false);
    }
  };

  if (confirmar) return <ConfirmarEmail email={confirmar} onVoltar={() => setConfirmar(null)} />;

  return (
    <AuthCard icone={UserPlus} titulo="Nova Conta" subtitulo="Mestres, alunos e responsáveis">
      <GoogleButton />
      <form onSubmit={handleCadastro}>
        <Campo label="Nome completo" autoComplete="name" minLength={2} maxLength={120} placeholder="Seu nome" {...campo('nome')} />
        <Campo label="E-mail" type="email" autoComplete="email" placeholder="seu@email.com" dica="É aluno? Use o e-mail que você passou ao seu mestre." {...campo('email')} />
        <Campo label="Crie uma senha" type="password" autoComplete="new-password" minLength={8} placeholder="No mínimo 8 caracteres" {...campo('senha')} />
        <BotaoPrincipal carregando={carregando}>Cadastrar</BotaoPrincipal>
      </form>
      <div className="mt-6 text-center">
        <Link to="/login" state={state} className={linkStyle}>Já tem uma conta? Faça login</Link>
      </div>
    </AuthCard>
  );
}
