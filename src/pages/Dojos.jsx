import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Check, LogOut, Trash2, UserPlus, X } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';

const PAPEIS = { ADMIN: 'Mestre', INSTRUTOR: 'Instrutor', MESARIO: 'Mesário', ALUNO: 'Aluno' };
const PERMISSOES = 'Mestre: controla tudo no dojo. Instrutor: alunos, eventos e notas. Mesário: só lança notas. Aluno: só vê a própria ficha.';

const botao = 'px-4 py-2 font-bold uppercase text-xs border-[3px] border-black shadow-[3px_3px_0px_0px_rgba(0,0,0,1)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all disabled:opacity-50 inline-flex items-center justify-center gap-2';
const cartao = 'bg-white border-[3px] border-black p-5 md:p-6 shadow-[6px_6px_0px_0px_rgba(0,0,0,1)]';
const input = 'w-full p-3 border-[3px] border-black bg-[#F3F0E6] focus:bg-white focus:outline-none font-bold text-sm';

const Carregando = () => <p className="font-black uppercase animate-pulse">Carregando...</p>;

// Executa a ação, mostra o resultado e atualiza dojos, atletas e permissões
function useAcao(fn, aoTerminar) {
  const queryClient = useQueryClient();
  const { atualizarUsuario } = useAuth();
  return useMutation({
    mutationFn: fn,
    onSuccess: async (r) => {
      toast.success(r?.message || 'Salvo!');
      queryClient.invalidateQueries({ queryKey: ['dojos'] });
      queryClient.invalidateQueries({ queryKey: ['atletas'] });
      await atualizarUsuario();
      aoTerminar?.(r);
    },
    onError: (e) => toast.error(e.message),
  });
}

function FormDojo({ dojo, onPronto }) {
  const [nome, setNome] = useState(dojo?.nome || '');
  const [logo, setLogo] = useState(dojo?.logo_url || '');
  const salvar = useAcao(() => base44.dojo.save({ id: dojo?.id, nome, logo_url: logo }), onPronto);
  return (
    <form onSubmit={(e) => { e.preventDefault(); salvar.mutate(); }} className={`${cartao} max-w-lg space-y-5`}>
      <h2 className="text-2xl font-black uppercase">{dojo ? 'Editar dojo' : 'Cadastrar meu dojo'}</h2>
      <label className="block">
        <span className="block text-sm font-black uppercase mb-1">Nome do dojo</span>
        <input required minLength={2} maxLength={120} className={input} value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex: Karate Shotokan Ituiutaba" />
      </label>
      <label className="block">
        <span className="block text-sm font-black uppercase mb-1">Link da logo (opcional)</span>
        <input type="url" className={input} value={logo} onChange={(e) => setLogo(e.target.value)} placeholder="https://..." />
      </label>
      {!dojo && <p className="text-xs font-bold text-slate-600">Você vira o mestre deste dojo e já pode cadastrar seus alunos.</p>}
      <button disabled={salvar.isPending} className={`${botao} w-full !py-4 bg-[#D32F2F] text-white`}>
        {salvar.isPending ? 'Salvando...' : dojo ? 'Salvar' : 'Cadastrar dojo'}
      </button>
    </form>
  );
}

function Explorar() {
  const { data: dojos = [], isLoading } = useQuery({ queryKey: ['dojos'], queryFn: () => base44.dojo.findMany() });
  const solicitar = useAcao((id) => base44.dojo.solicitar(id));
  if (isLoading) return <Carregando />;
  if (!dojos.length) return <p className="font-bold">Nenhum dojo cadastrado ainda. Que tal cadastrar o seu?</p>;
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {dojos.map((d) => (
        <div key={d.id} className={`${cartao} flex flex-col`}>
          {d.logo_url && <img src={d.logo_url} alt="" referrerPolicy="no-referrer" className="h-16 w-16 object-cover border-[2px] border-black mb-4" />}
          <h3 className="text-xl font-black uppercase mb-1 break-words">{d.nome}</h3>
          <p className="text-xs font-bold text-slate-500 uppercase">Fundador: {d.criador.nome}</p>
          <p className="text-xs font-bold text-slate-500 uppercase mb-4">{d.total_atletas} aluno(s)</p>
          <div className="mt-auto">
            {d.meu_status === 'ACEITO' ? (
              <span className="block text-center py-2 border-[3px] border-black bg-green-300 font-black uppercase text-xs">Você é {PAPEIS[d.meu_papel]}</span>
            ) : d.meu_status === 'PENDENTE' ? (
              <span className="block text-center py-2 border-[3px] border-black bg-amber-200 font-black uppercase text-xs">Aguardando o mestre</span>
            ) : (
              <button disabled={solicitar.isPending} onClick={() => solicitar.mutate(d.id)} className={`${botao} w-full bg-black text-white`}>Pedir para entrar</button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

function PainelDojo({ dojo, semDojo }) {
  const { user } = useAuth();
  const [editando, setEditando] = useState(false);
  const responder = useAcao(({ id, status }) => base44.dojo.responder(id, status));
  const mudarPapel = useAcao(({ id, papel }) => base44.dojo.mudarPapel(dojo.id, id, papel));
  const remover = useAcao((id) => base44.dojo.removerMembro(dojo.id, id));
  const importar = useAcao(() => base44.dojo.importarSemDojo(dojo.id));
  const apagar = useAcao(() => base44.dojo.remove(dojo.id));

  const pendentes = dojo.membros.filter((m) => m.status === 'PENDENTE');
  const aceitos = dojo.membros.filter((m) => m.status === 'ACEITO');
  const confirmar = (texto, fn) => { if (window.confirm(texto)) fn(); };

  if (editando) {
    return (
      <div className="space-y-3">
        <FormDojo dojo={dojo} onPronto={() => setEditando(false)} />
        <button className={`${botao} bg-white`} onClick={() => setEditando(false)}>Cancelar</button>
      </div>
    );
  }

  return (
    <section className={`${cartao} space-y-6`}>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-2xl font-black uppercase text-[#D32F2F] break-words">{dojo.nome}</h2>
          <p className="text-xs font-bold uppercase text-slate-600">{dojo.total_atletas} aluno(s) na lista</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to={`/Atletas?novo=${dojo.id}`} className={`${botao} bg-[#D32F2F] text-white`}><UserPlus className="w-4 h-4" /> Cadastrar aluno</Link>
          <button className={`${botao} bg-white`} onClick={() => setEditando(true)}>Editar</button>
          <button
            className={`${botao} bg-white text-red-600`} title="Apagar dojo" aria-label="Apagar dojo" disabled={apagar.isPending}
            onClick={() => confirmar(`Apagar o dojo ${dojo.nome} e os eventos dele?`, () => apagar.mutate())}
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {semDojo > 0 && (
        <div className="border-[3px] border-black bg-amber-100 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm font-bold">Há {semDojo} atleta(s) antigo(s) sem dojo. Só administradores conseguem vê-los.</p>
          <button
            className={`${botao} bg-white shrink-0`} disabled={importar.isPending}
            onClick={() => confirmar(`Colocar os ${semDojo} atletas sem dojo em ${dojo.nome}?`, () => importar.mutate())}
          >
            Trazer para cá
          </button>
        </div>
      )}

      <div>
        <h3 className="font-black uppercase text-sm mb-2">Pedidos de entrada ({pendentes.length})</h3>
        {!pendentes.length && <p className="text-sm font-bold text-slate-500">Nenhum pedido no momento.</p>}
        <ul className="space-y-2">
          {pendentes.map((m) => (
            <li key={m.id} className="border-2 border-black bg-[#F3F0E6] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-black uppercase text-sm truncate">{m.usuario.nome}</p>
                <p className="text-xs font-bold text-slate-600 break-all">{m.usuario.email}</p>
              </div>
              <div className="flex gap-2">
                <button disabled={responder.isPending} className={`${botao} bg-green-400`} onClick={() => responder.mutate({ id: m.id, status: 'ACEITO' })}><Check className="w-4 h-4" /> Aceitar</button>
                <button disabled={responder.isPending} className={`${botao} bg-white`} onClick={() => responder.mutate({ id: m.id, status: 'RECUSADO' })}><X className="w-4 h-4" /> Recusar</button>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h3 className="font-black uppercase text-sm">Pessoas com conta ({aceitos.length})</h3>
        <p className="text-xs font-medium text-slate-600 mb-2">{PERMISSOES}</p>
        <ul className="space-y-2">
          {aceitos.map((m) => (
            <li key={m.id} className="border-2 border-black p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="font-black uppercase text-sm truncate">{m.usuario.nome}{m.usuario.id === user.id && ' (você)'}</p>
                <p className="text-xs font-bold text-slate-600 break-all">{m.usuario.email}</p>
              </div>
              <div className="flex gap-2 shrink-0">
                <select
                  aria-label={`Papel de ${m.usuario.nome}`} value={m.papel} disabled={mudarPapel.isPending}
                  onChange={(e) => mudarPapel.mutate({ id: m.id, papel: e.target.value })}
                  className="p-2 border-2 border-black font-bold text-xs uppercase bg-white"
                >
                  {Object.entries(PAPEIS).map(([valor, nome]) => <option key={valor} value={valor}>{nome}</option>)}
                </select>
                <button
                  className="p-2 border-2 border-black bg-red-100 text-red-600 hover:bg-red-600 hover:text-white" title="Tirar do dojo" aria-label={`Tirar ${m.usuario.nome} do dojo`}
                  onClick={() => confirmar(`Tirar ${m.usuario.nome} do dojo? A ficha e as notas continuam com você.`, () => remover.mutate(m.id))}
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Gerenciar({ onCriar }) {
  const { data, isLoading } = useQuery({ queryKey: ['dojos', 'gerenciar'], queryFn: () => base44.dojo.gerenciar() });
  if (isLoading) return <Carregando />;
  if (!data?.dojos.length) {
    return (
      <div className={cartao}>
        <p className="font-bold mb-4">Você ainda não é mestre de nenhum dojo.</p>
        <button onClick={onCriar} className={`${botao} bg-[#D32F2F] text-white`}>Cadastrar meu dojo</button>
      </div>
    );
  }
  return <div className="space-y-8">{data.dojos.map((d) => <PainelDojo key={d.id} dojo={d} semDojo={data.sem_dojo} />)}</div>;
}

export default function Dojos() {
  const { dojos, admin } = useAuth();
  const [aba, setAba] = useState(admin || dojos.some((d) => d.papel === 'ADMIN') ? 'gerenciar' : 'explorar');
  const abas = [['gerenciar', 'Meus dojos'], ['explorar', 'Explorar'], ['criar', '+ Cadastrar dojo']];
  return (
    <div className="p-4 md:p-8 max-w-6xl mx-auto">
      <h1 className="text-3xl md:text-4xl font-black uppercase italic tracking-tighter mb-6">Dojos</h1>
      <div className="flex flex-wrap gap-2 mb-8 border-b-[4px] border-black pb-5">
        {abas.map(([id, nome]) => (
          <button key={id} onClick={() => setAba(id)} className={`${botao} ${aba === id ? 'bg-black text-white' : 'bg-white hover:bg-slate-100'}`}>{nome}</button>
        ))}
      </div>
      {aba === 'explorar' && <Explorar />}
      {aba === 'gerenciar' && <Gerenciar onCriar={() => setAba('criar')} />}
      {aba === 'criar' && <FormDojo onPronto={() => setAba('gerenciar')} />}
    </div>
  );
}
