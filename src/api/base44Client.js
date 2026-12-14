import axios from 'axios';

// Endereço do backend: VITE_API_URL manda; sem ela, usa o local em dev e o da Vercel em produção.
const API_URL = import.meta.env.VITE_API_URL
  || (import.meta.env.DEV ? 'http://localhost:3000/api' : 'https://karate-backend.vercel.app/api');

export const TOKEN_KEY = 'karate_token';
export const USER_KEY = 'karate_user';

// Único ponto de acesso à API: coloca o token em toda chamada e traduz os erros.
export const api = axios.create({ baseURL: API_URL, timeout: 30000 });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use((r) => r, (error) => {
  const { response, config } = error;
  // Sessão vencida: avisa o AuthContext, que volta para o login
  if (response?.status === 401 && config?.headers?.Authorization) {
    window.dispatchEvent(new Event('karate:sessao-expirada'));
  }
  const erro = new Error(response?.data?.error || (response ? 'Erro no servidor.' : 'Sem conexão com o servidor. Tente de novo.'));
  erro.status = response?.status;
  erro.dados = response?.data;
  return Promise.reject(erro);
});

const dados = (promessa) => promessa.then((r) => r.data);

const recurso = (rota) => ({
  findMany: (params) => dados(api.get(rota, { params })),
  findOne: (id) => dados(api.get(`${rota}/${id}`)),
  create: (data) => dados(api.post(rota, data)),
  update: (id, data) => dados(api.put(`${rota}/${id}`, data)),
  // Cria ou atualiza conforme tenha id (o formato que os formulários usam)
  save: ({ id, ...data }) => dados(id ? api.put(`${rota}/${id}`, data) : api.post(rota, data)),
  remove: (id) => dados(api.delete(`${rota}/${id}`)),
});

export const base44 = {
  auth: {
    config: () => dados(api.get('/config')),
    me: () => dados(api.get('/me')),
    login: (d) => dados(api.post('/login', d)),
    google: (credential) => dados(api.post('/login/google', { credential })),
    cadastro: (d) => dados(api.post('/cadastro', d)),
    verificar: (d) => dados(api.post('/verificar-email', d)),
    reenviar: (email) => dados(api.post('/reenviar-codigo', { email })),
    esqueci: (email) => dados(api.post('/esqueci-senha', { email })),
    redefinir: (d) => dados(api.post('/redefinir-senha', d)),
  },
  atleta: recurso('/atletas'),
  evento: recurso('/eventos'),
  pontuacaoKata: recurso('/pontuacoes/kata'),
  pontuacaoKumite: recurso('/pontuacoes/kumite'),
  vinculo: recurso('/vinculos'),
  meta: recurso('/metas'),
  presenca: {
    findMany: (params) => dados(api.get('/presencas', { params })),
    salvar: (d) => dados(api.put('/presencas', d)),
  },
  usuario: {
    ...recurso('/usuarios'),
    mudarRole: (id, role) => dados(api.put(`/usuarios/${id}/role`, { role })),
  },
  dojo: {
    ...recurso('/dojos'),
    gerenciar: () => dados(api.get('/dojos/gerenciar')),
    solicitar: (id) => dados(api.post(`/dojos/${id}/solicitar`)),
    responder: (id, status) => dados(api.put(`/dojos/solicitacoes/${id}`, { status })),
    mudarPapel: (id, membroId, papel) => dados(api.put(`/dojos/${id}/membros/${membroId}`, { papel })),
    removerMembro: (id, membroId) => dados(api.delete(`/dojos/${id}/membros/${membroId}`)),
    importarSemDojo: (id) => dados(api.post(`/dojos/${id}/importar-sem-dojo`)),
  },
};
