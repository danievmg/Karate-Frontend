import { format } from 'date-fns';

// Datas de formulário são gravadas como meia-noite UTC. Convertidas direto para o horário do
// Brasil, apareceriam no dia anterior; por isso são lidas como "dia do calendário".
export function lerData(valor) {
  if (!valor) return null;
  const texto = typeof valor === 'string' ? valor : new Date(valor).toISOString();
  const dia = texto.match(/^(\d{4})-(\d{2})-(\d{2})(T00:00:00(\.000)?Z)?$/);
  const d = dia ? new Date(+dia[1], dia[2] - 1, +dia[3]) : new Date(texto);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatarData(valor, modelo = 'dd/MM/yyyy', opcoes) {
  const d = lerData(valor);
  return d ? format(d, modelo, opcoes) : '';
}

// Para <input type="date">
export const paraInput = (valor) => formatarData(valor, 'yyyy-MM-dd');
export const hoje = () => format(new Date(), 'yyyy-MM-dd');
