import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Trash2, UserCog } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';

const PAPEIS = { ADMIN: 'Mestre', INSTRUTOR: 'Instrutor', MESARIO: 'Mesário', ALUNO: 'Aluno' };

export default function Usuarios() {
  const { user: eu } = useAuth();
  const queryClient = useQueryClient();
  const { data: usuarios = [], isLoading } = useQuery({ queryKey: ['usuarios'], queryFn: () => base44.usuario.findMany() });

  const opcoes = {
    onSuccess: (r) => { toast.success(r.message); queryClient.invalidateQueries({ queryKey: ['usuarios'] }); },
    onError: (e) => toast.error(e.message),
  };
  const mudarRole = useMutation({ mutationFn: ({ id, role }) => base44.usuario.mudarRole(id, role), ...opcoes });
  const apagar = useMutation({ mutationFn: (id) => base44.usuario.remove(id), ...opcoes });

  return (
    <div className="p-4 md:p-8 max-w-5xl mx-auto">
      <div className="flex items-center gap-4 border-b-[4px] border-black pb-4 mb-8">
        <div className="w-12 h-12 shrink-0 bg-[#D32F2F] border-[3px] border-black flex items-center justify-center shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
          <UserCog className="w-6 h-6 text-white" />
        </div>
        <div>
          <h1 className="text-3xl font-black uppercase italic tracking-tighter">Usuários</h1>
          <p className="font-bold text-slate-600 text-xs">O papel de cada um dentro do dojo é definido pelo mestre, na tela Dojos.</p>
        </div>
      </div>

      {isLoading ? <p className="font-black uppercase animate-pulse">Carregando...</p> : (
        <div className="bg-white border-[4px] border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-black text-white uppercase text-sm font-black">
                <th className="p-4">Nome / E-mail</th>
                <th className="p-4">Dojos</th>
                <th className="p-4">Acesso ao sistema</th>
                <th className="p-4 text-center">Ações</th>
              </tr>
            </thead>
            <tbody>
              {usuarios.map((u) => (
                <tr key={u.id} className="border-b-[3px] border-black last:border-b-0">
                  <td className="p-4">
                    <div className="font-black uppercase">{u.nome}</div>
                    <div className="text-xs font-bold text-slate-500">{u.email}</div>
                    {!u.email_verificado && <div className="text-[10px] font-black uppercase text-amber-700">E-mail não confirmado</div>}
                  </td>
                  <td className="p-4 text-xs font-bold">
                    {u.membros_dojo.map((m, i) => <div key={i}>{m.dojo.nome} ({PAPEIS[m.papel]})</div>)}
                  </td>
                  <td className="p-4">
                    <select
                      aria-label={`Acesso de ${u.nome}`}
                      value={u.role === 'admin' ? 'admin' : 'aluno'}
                      disabled={u.id === eu.id || mudarRole.isPending}
                      onChange={(e) => mudarRole.mutate({ id: u.id, role: e.target.value })}
                      className={`p-2 border-[2px] border-black font-bold text-xs uppercase disabled:opacity-60 ${u.role === 'admin' ? 'bg-[#D32F2F] text-white' : 'bg-white'}`}
                    >
                      <option value="aluno">Usuário</option>
                      <option value="admin">Administrador</option>
                    </select>
                  </td>
                  <td className="p-4 text-center">
                    <button
                      onClick={() => window.confirm(`Remover a conta de ${u.nome}?`) && apagar.mutate(u.id)}
                      disabled={u.role === 'admin'}
                      aria-label={`Remover ${u.nome}`}
                      title={u.role === 'admin' ? 'Tire o acesso de administrador antes' : 'Remover conta'}
                      className="p-2 border-[2px] border-black hover:bg-black hover:text-white disabled:opacity-40 disabled:pointer-events-none"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
