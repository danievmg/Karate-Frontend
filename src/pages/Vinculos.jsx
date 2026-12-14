import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Trash2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';

const input = 'w-full p-3 border-[3px] border-black bg-[#F3F0E6] font-bold text-sm focus:outline-none focus:bg-white';
const rotulo = 'block text-sm font-black uppercase text-black mb-1';
const VAZIO = { atleta_id: '', responsavel_email: '', parentesco: 'Pai/Mãe' };

export default function Vinculos() {
  const { user, podeGerir } = useAuth();
  const queryClient = useQueryClient();
  const [form, setForm] = useState(VAZIO);
  const campo = (nome) => ({ value: form[nome], onChange: (e) => setForm({ ...form, [nome]: e.target.value }) });

  const { data: atletas = [] } = useQuery({ queryKey: ['atletas'], queryFn: () => base44.atleta.findMany() });
  const { data: vinculos = [] } = useQuery({ queryKey: ['vinculos'], queryFn: () => base44.vinculo.findMany() });
  // Só o mestre/instrutor ou o próprio aluno autoriza um responsável
  const meus = atletas.filter((a) => a.usuario_id === user.id || podeGerir(a.dojo_id));

  const aoSalvar = (r) => {
    toast.success(r.message);
    queryClient.invalidateQueries({ queryKey: ['vinculos'] });
    queryClient.invalidateQueries({ queryKey: ['atletas'] });
  };
  const onError = (e) => toast.error(e.message);
  const criar = useMutation({ mutationFn: base44.vinculo.create, onSuccess: (r) => { aoSalvar(r); setForm(VAZIO); }, onError });
  const remover = useMutation({ mutationFn: base44.vinculo.remove, onSuccess: aoSalvar, onError });

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto space-y-8">
      <div className="border-b-[4px] border-black pb-5">
        <h1 className="text-3xl font-black uppercase italic tracking-tighter">Responsáveis</h1>
        <p className="font-bold uppercase text-slate-600 text-xs mt-1">Autorize pai, mãe ou familiar a acompanhar um aluno</p>
      </div>

      {meus.length > 0 && (
        <form onSubmit={(e) => { e.preventDefault(); criar.mutate(form); }} className="bg-white border-[4px] border-black p-6 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] max-w-lg space-y-5">
          <label className="block">
            <span className={rotulo}>Aluno</span>
            <select required className={input} {...campo('atleta_id')}>
              <option value="">Selecione</option>
              {meus.map((a) => <option key={a.id} value={a.id}>{a.nome}</option>)}
            </select>
          </label>
          <label className="block">
            <span className={rotulo}>E-mail do responsável</span>
            <input type="email" required className={input} placeholder="responsavel@email.com" {...campo('responsavel_email')} />
            <span className="text-[10px] font-bold uppercase text-slate-500 mt-1 block">O responsável já precisa ter uma conta no sistema.</span>
          </label>
          <label className="block">
            <span className={rotulo}>Parentesco</span>
            <select className={input} {...campo('parentesco')}>
              {['Pai/Mãe', 'Irmão/Irmã', 'Tio/Tia', 'Avô/Avó', 'Outro'].map((p) => <option key={p}>{p}</option>)}
            </select>
          </label>
          <button disabled={criar.isPending} className="w-full bg-[#D32F2F] text-white py-4 font-black uppercase border-[3px] border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:opacity-50">
            {criar.isPending ? 'Salvando...' : 'Autorizar'}
          </button>
        </form>
      )}

      <section>
        <h2 className="font-black uppercase mb-3">Vínculos ({vinculos.length})</h2>
        {!vinculos.length && <p className="font-bold text-slate-600 text-sm">Nenhum responsável vinculado ainda.</p>}
        <ul className="space-y-3">
          {vinculos.map((v) => (
            <li key={v.id} className="bg-white border-[3px] border-black p-4 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="font-black uppercase text-sm">{v.atleta.nome}</p>
                <p className="text-xs font-bold text-slate-600 break-words">{v.parentesco}: {v.responsavel.nome} ({v.responsavel.email})</p>
              </div>
              <button
                aria-label="Remover vínculo" title="Remover vínculo" className="p-2 border-2 border-black bg-red-100 text-red-600 hover:bg-red-600 hover:text-white"
                onClick={() => window.confirm('Remover este vínculo? O responsável deixa de ver o aluno.') && remover.mutate(v.id)}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
