import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Trash2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { INDICADORES, progressoMeta } from '@/lib/analise';
import { formatarData, hoje } from '@/lib/datas';

const campo = 'border-2 border-black p-2 font-bold text-xs bg-white w-full';

export default function Metas({ atletaId, dados, podeEditar }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ indicador: 'media_kata', alvo: '', prazo: '' });
  const muda = (nome) => (e) => setForm({ ...form, [nome]: e.target.value });
  const { data: metas = [] } = useQuery({ queryKey: ['metas', atletaId], queryFn: () => base44.meta.findMany({ atleta_id: atletaId }) });

  const opcoes = (mensagem) => ({
    onSuccess: () => { toast.success(mensagem); queryClient.invalidateQueries({ queryKey: ['metas', atletaId] }); },
    onError: (e) => toast.error(e.message),
  });
  const criar = useMutation({ mutationFn: () => base44.meta.create({ ...form, atleta_id: atletaId }), ...opcoes('Meta criada!') });
  const remover = useMutation({ mutationFn: base44.meta.remove, ...opcoes('Meta removida.') });

  return (
    <section className="bg-white border-[3px] border-black shadow-[5px_5px_0px_0px_rgba(0,0,0,1)]">
      <div className="bg-black text-white p-3 font-black uppercase text-xs tracking-widest">Metas</div>
      <div className="p-5 space-y-5">
        {!metas.length && <p className="text-sm font-bold text-slate-600">Nenhuma meta definida.</p>}
        {metas.map((m) => {
          const p = progressoMeta(m, dados);
          const { nome, formato } = INDICADORES[m.indicador];
          const situacao = p.atingida ? 'Atingida' : p.vencida ? 'Prazo vencido' : p.valor == null ? 'Sem registros ainda' : 'Em andamento';
          return (
            <div key={m.id}>
              <div className="flex justify-between items-start gap-3">
                <div>
                  <p className="font-black text-sm">{nome}: chegar a {formato(m.alvo)}</p>
                  <p className="text-xs text-slate-600">{situacao} | agora {formato(p.valor)} | até {formatarData(m.prazo)}</p>
                </div>
                {podeEditar && (
                  <button aria-label="Remover meta" title="Remover meta" className="p-1.5 border-2 border-black text-red-600 hover:bg-red-100"
                    onClick={() => window.confirm('Remover esta meta?') && remover.mutate(m.id)}><Trash2 className="w-4 h-4" /></button>
                )}
              </div>
              <div className="h-3 mt-2 border-2 border-black bg-[#F3F0E6]" role="progressbar" aria-label={nome} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p.percentual)}>
                <div className={`h-full ${p.atingida ? 'bg-emerald-600' : 'bg-[#D32F2F]'}`} style={{ width: `${p.percentual}%` }} />
              </div>
            </div>
          );
        })}
        {podeEditar && (
          <form onSubmit={(e) => { e.preventDefault(); criar.mutate(undefined, { onSuccess: () => setForm({ ...form, alvo: '' }) }); }}
            className="grid grid-cols-2 md:grid-cols-4 gap-3 items-end border-t-2 border-black pt-4">
            <label className="text-[10px] font-black uppercase col-span-2 md:col-span-1">Indicador
              <select className={campo} value={form.indicador} onChange={muda('indicador')}>
                {Object.entries(INDICADORES).map(([id, i]) => <option key={id} value={id}>{i.nome}</option>)}
              </select>
            </label>
            <label className="text-[10px] font-black uppercase">Alvo
              <input required type="number" min="0.1" step="0.1" max={INDICADORES[form.indicador].maximo} className={campo} value={form.alvo} onChange={muda('alvo')} />
            </label>
            <label className="text-[10px] font-black uppercase">Prazo
              <input required type="date" min={hoje()} className={campo} value={form.prazo} onChange={muda('prazo')} />
            </label>
            <button disabled={criar.isPending} className="col-span-2 md:col-span-1 border-2 border-black bg-black text-white p-2 font-black uppercase text-xs disabled:opacity-50">Criar meta</button>
          </form>
        )}
        <p className="text-[11px] text-slate-600">O progresso conta só os registros feitos a partir do dia em que a meta foi criada.</p>
      </div>
    </section>
  );
}
