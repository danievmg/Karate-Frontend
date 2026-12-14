import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { KeyRound } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import AuthCard, { BotaoPrincipal, Campo, linkStyle } from '@/components/auth/AuthCard';
import { campoCodigo } from '@/components/auth/ConfirmarEmail';

export default function RecuperarSenha() {
  const { entrar } = useAuth();
  const [enviado, setEnviado] = useState(false);
  const [email, setEmail] = useState('');
  const [codigo, setCodigo] = useState('');
  const [senha, setSenha] = useState('');
  const [carregando, setCarregando] = useState(false);

  const enviar = async (e) => {
    e.preventDefault();
    setCarregando(true);
    try {
      if (!enviado) {
        toast.info((await base44.auth.esqueci(email)).message);
        setEnviado(true);
      } else {
        entrar(await base44.auth.redefinir({ email, codigo, senha }));
        toast.success('Senha alterada!');
        return;
      }
    } catch (erro) {
      toast.error(erro.message);
    }
    setCarregando(false);
  };

  return (
    <AuthCard icone={KeyRound} titulo="Nova Senha" subtitulo="Recuperação por e-mail">
      <form onSubmit={enviar}>
        <Campo label="E-mail da conta" type="email" autoComplete="email" readOnly={enviado} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="seu@email.com" />
        {enviado && (
          <>
            <Campo {...campoCodigo} autoFocus value={codigo} onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ''))} />
            <Campo label="Nova senha" type="password" autoComplete="new-password" minLength={8} value={senha} onChange={(e) => setSenha(e.target.value)} placeholder="No mínimo 8 caracteres" />
          </>
        )}
        <BotaoPrincipal carregando={carregando}>{enviado ? 'Salvar nova senha' : 'Enviar código'}</BotaoPrincipal>
      </form>
      <div className="mt-6 flex justify-between">
        <Link to="/login" className={linkStyle}>Voltar ao login</Link>
        {enviado && <button type="button" onClick={() => { setEnviado(false); setCodigo(''); }} className={linkStyle}>Pedir outro código</button>}
      </div>
    </AuthCard>
  );
}
