import React, { useState } from 'react';
import { toast } from 'sonner';
import { MailCheck } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import AuthCard, { BotaoPrincipal, Campo, linkStyle } from './AuthCard';

export const campoCodigo = {
  label: 'Código de 6 números', inputMode: 'numeric', autoComplete: 'one-time-code',
  pattern: '[0-9]{6}', maxLength: 6, placeholder: '000000',
};

// Passo do código, usado depois do cadastro e por quem tenta entrar sem ter confirmado o e-mail
export default function ConfirmarEmail({ email, onVoltar }) {
  const { entrar } = useAuth();
  const [codigo, setCodigo] = useState('');
  const [carregando, setCarregando] = useState(false);

  const confirmar = async (e) => {
    e.preventDefault();
    setCarregando(true);
    try {
      const usuario = entrar(await base44.auth.verificar({ email, codigo }));
      toast.success(`Conta confirmada. Bem-vindo, ${usuario.nome}!`);
    } catch (erro) {
      toast.error(erro.message);
      setCarregando(false);
    }
  };

  const reenviar = () => base44.auth.reenviar(email).then((r) => toast.info(r.message), (e) => toast.error(e.message));

  return (
    <AuthCard icone={MailCheck} titulo="Confirme seu e-mail" subtitulo="Falta só um passo">
      <p className="text-sm font-bold mb-4">
        Enviamos um código para <span className="break-all text-[#D32F2F]">{email}</span>. Olhe também a caixa de spam.
      </p>
      <form onSubmit={confirmar}>
        <Campo {...campoCodigo} autoFocus value={codigo} onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ''))} />
        <BotaoPrincipal carregando={carregando}>Confirmar</BotaoPrincipal>
      </form>
      <div className="mt-6 flex justify-between">
        <button type="button" onClick={onVoltar} className={linkStyle}>Voltar</button>
        <button type="button" onClick={reenviar} className={linkStyle}>Enviar de novo</button>
      </div>
    </AuthCard>
  );
}
