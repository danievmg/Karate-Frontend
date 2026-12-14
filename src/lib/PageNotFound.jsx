import { Link } from 'react-router-dom';

export default function PageNotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[#F3F0E6]">
      <div className="max-w-md w-full bg-white border-[4px] border-black p-8 text-center shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
        <h1 className="text-7xl font-black text-[#D32F2F]">404</h1>
        <p className="mt-2 font-bold uppercase text-sm">Página não encontrada</p>
        <Link to="/" className="mt-6 block border-[3px] border-black bg-black text-white py-3 font-black uppercase text-sm">
          Voltar ao início
        </Link>
      </div>
    </div>
  );
}
