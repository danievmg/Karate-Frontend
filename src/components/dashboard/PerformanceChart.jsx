import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';

export default function PerformanceChart({ data, title, dataKey1, dataKey2, label1, label2, dominio = [5, 10] }) {
  return (
    <div className="bg-white border-[3px] border-black shadow-[5px_5px_0px_0px_rgba(0,0,0,1)] overflow-hidden">
      <div className="bg-black text-white p-2 font-black uppercase text-center text-xs tracking-widest border-b-[3px] border-black">
        {title}
      </div>
      <div className="p-4 bg-[#F3F0E6]">
        <div className="h-72">
          {!data.length ? (
            <p className="h-full flex items-center justify-center text-slate-600 font-bold uppercase text-xs">Sem registros neste filtro</p>
          ) : <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 10, right: 24, left: -20, bottom: 0 }}>
              <CartesianGrid stroke="#d6d1c0" vertical={false} />
              <XAxis dataKey="data" tick={{ fontSize: 10, fontWeight: 'bold', fill: '#000' }} axisLine={{ stroke: '#000', strokeWidth: 2 }} />
              <YAxis domain={dominio} ticks={dominio[1] === 10 ? [5, 6, 7, 8, 9, 10] : undefined} allowDecimals={false} tick={{ fontSize: 10, fontWeight: 'bold', fill: '#000' }} axisLine={{ stroke: '#000', strokeWidth: 2 }} />
              <Tooltip contentStyle={{ border: '2px solid black', borderRadius: '0', fontWeight: 'bold' }} />
              <Legend formatter={(v) => <span style={{ color: '#000' }}>{v}</span>} wrapperStyle={{ paddingTop: '10px', fontSize: '10px', fontWeight: 'bold', textTransform: 'uppercase' }} />
              <Line type="linear" dataKey={dataKey1} name={label1} stroke="#D32F2F" strokeWidth={2} dot={{ r: 4, fill: '#D32F2F', strokeWidth: 0 }} />
              {dataKey2 && (
                <Line type="linear" dataKey={dataKey2} name={label2} stroke="#3b82f6" strokeWidth={2} dot={{ r: 4, fill: '#3b82f6', strokeWidth: 0 }} />
              )}
            </LineChart>
          </ResponsiveContainer>}
        </div>
      </div>
    </div>
  );
}