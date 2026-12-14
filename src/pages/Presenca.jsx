import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { formatarData, hoje } from '@/lib/datas';

const campo = 'border-[3px] border-black p-2 font-bold text-sm bg-white w-full';

// Recriada (key) a cada dojo/dia, então começa sempre do que está salvo
function Lista({ dojoId, data, atletas, salvas }) {
  const queryClient = useQueryClient();
  const jaFeita = salvas.length > 0;
  const [faltas, setFaltas] = useState(() => new Set(salvas.filter((p) => !p.presente).map((p) => p.atleta_id)));
  const alternar = (id) => setFaltas((f) => { const n = new Set(f); if (!n.delete(id)) n.add(id); return n; });
  const salvar = useMutation({
    mutationFn: () => base44.presenca.salvar({ dojo_id: dojoId, data, presencas: atletas.map((a) => ({ atleta_id: a.id, presente: !faltas.has(a.id) })) }),
    onSuccess: (r) => { toast.success(r.message); queryClient.invalidateQueries({ queryKey: ['presencas'] }); },
    onError: (e) => toast.error(e.message),
  });
  return (
    <>
      <p className="text-sm font-bold">
        {jaFeita ? 'Chamada já feita neste dia. Salvar de novo corrige.' : 'Todos começam como presentes: toque em quem faltou.'}
      </p>
      <ul className="space-y-2">
        {atletas.map((a) => {
          const presente = !faltas.has(a.id);
          return (
            <li key={a.id}>
              <button aria-pressed={presente} onClick={() => alternar(a.id)}
                className="w-full flex items-center justify-between gap-3 bg-white border-[3px] border-black p-3 text-left hover:bg-slate-50">
                <span className="font-black uppercase text-sm truncate">{a.nome}</span>
                <span className={`shrink-0 w-24 text-center border-2 border-black py-1 text-xs font-black uppercase ${presente ? 'bg-green-300' : 'bg-red-200'}`}>{presente ? 'Presente' : 'Faltou'}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <button disabled={salvar.isPending} onClick={() => salvar.mutate()}
        className="w-full bg-[#D32F2F] text-white border-[3px] border-black py-4 font-black uppercase text-sm shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] disabled:opacity-50">
        {salvar.isPending ? 'Salvando...' : `Salvar chamada (${atletas.length - faltas.size} de ${atletas.length})`}
      </button>
    </>
  );
}

export default function Presenca() {
  const { admin, dojosMesa } = useAuth();
  const { data: todosDojos = [] } = useQuery({ queryKey: ['dojos'], queryFn: () => base44.dojo.findMany(), enabled: admin });
  const dojos = admin ? todosDojos : dojosMesa;
  const [escolhido, setEscolhido] = useState('');
  const [data, setData] = useState(hoje());
  const dojoId = Number(escolhido) || dojos[0]?.id;

  const { data: todosAtletas = [], isLoading } = useQuery({ queryKey: ['atletas'], queryFn: () => base44.atleta.findMany() });
  const atletas = todosAtletas.filter((a) => a.dojo_id === dojoId);
  const salvas = useQuery({
    queryKey: ['presencas', 'chamada', dojoId, data],
    queryFn: () => base44.presenca.findMany({ dojo_id: dojoId, data }),
    enabled: !!dojoId && !!data,
  });

  return (
    <div className="p-4 md:p-8 max-w-3xl mx-auto space-y-6">
      <div className="border-b-[4px] border-black pb-5">
        <h1 className="text-3xl font-black uppercase italic tracking-tighter">Chamada</h1>
        <p className="font-bold text-slate-600 text-xs mt-1">A frequência entra na análise de cada atleta.</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="text-xs font-black uppercase">Dojo
          <select className={campo} value={dojoId || ''} onChange={(e) => setEscolhido(e.target.value)}>
            {dojos.map((d) => <option key={d.id} value={d.id}>{d.nome}</option>)}
          </select>
        </label>
        <label className="text-xs font-black uppercase">Dia do treino
          <input type="date" max={hoje()} className={campo} value={data} onChange={(e) => setData(e.target.value)} />
        </label>
      </div>
      {isLoading || salvas.isFetching ? <p className="font-black uppercase animate-pulse">Carregando...</p>
        : salvas.error ? <p className="font-bold text-red-700">{salvas.error.message}</p>
          : !data ? <p className="font-bold">Escolha o dia do treino.</p>
            : atletas.length ? <Lista key={`${dojoId}-${formatarData(data)}-${salvas.dataUpdatedAt}`} dojoId={dojoId} data={data} atletas={atletas} salvas={salvas.data || []} />
              : <p className="font-bold">Este dojo ainda não tem alunos. <Link to="/Atletas" className="underline text-[#D32F2F]">Cadastrar aluno</Link></p>}
    </div>
  );
}
