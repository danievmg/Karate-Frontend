import React, { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';

let scriptGoogle;
function carregarGoogle() {
  scriptGoogle ??= new Promise((ok, erro) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = () => ok(window.google);
    s.onerror = () => { scriptGoogle = undefined; s.remove(); erro(new Error('Google indisponível')); };
    document.head.appendChild(s);
  });
  return scriptGoogle;
}

// Botão oficial do Google. O ID do cliente vem do backend (/config); sem ele, o botão não aparece.
export default function GoogleButton() {
  const alvo = useRef(null);
  const { entrar } = useAuth();
  const [pronto, setPronto] = useState(false);

  useEffect(() => {
    let ativo = true;
    (async () => {
      const { googleClientId } = await base44.auth.config();
      if (!googleClientId || !ativo) return;
      const google = await carregarGoogle();
      if (!ativo || !alvo.current) return;
      google.accounts.id.initialize({
        client_id: googleClientId,
        callback: async ({ credential }) => {
          try {
            const usuario = entrar(await base44.auth.google(credential));
            toast.success(`Bem-vindo, ${usuario.nome}!`);
          } catch (e) {
            toast.error(e.message);
          }
        },
      });
      google.accounts.id.renderButton(alvo.current, {
        theme: 'outline', size: 'large', shape: 'rectangular', text: 'continue_with', locale: 'pt-BR',
        width: Math.min(400, alvo.current.parentElement.clientWidth),
      });
      setPronto(true);
    })().catch((e) => console.warn('[google]', e.message));
    return () => { ativo = false; };
  }, [entrar]);

  return (
    <div className={pronto ? 'mb-6' : ''}>
      <div ref={alvo} className="flex justify-center" />
      {pronto && (
        <div className="flex items-center gap-3 mt-6 text-[10px] font-black uppercase text-slate-500">
          <span className="h-[3px] flex-1 bg-black" />ou com e-mail<span className="h-[3px] flex-1 bg-black" />
        </div>
      )}
    </div>
  );
}
