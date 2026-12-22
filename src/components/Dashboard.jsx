import { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CHECKLIST_SECTIONS } from '../config/schema.js';
import { Card, CardTitle } from './ui.jsx';

const STATUS_COLORS = { OK: '#3264a1', 'N/A': '#94a3b8', Pendente: '#e49b26' };
const STATUS_OPTIONS = ['OK', 'N/A', 'Pendente'];
const CHART_TOOLTIP_STYLE = {
  backgroundColor: '#15201d',
  border: '1px solid #475569',
  borderRadius: '8px',
  color: '#f1f5f9',
};

const isNewVisit = (visit) =>
  Array.isArray(visit.data?.inventario)
  && visit.data.checklists
  && typeof visit.data.checklists === 'object';

const getChecks = (visit) =>
  Object.values(visit.data?.checklists || {}).flatMap((section) =>
    Object.values(section || {}).filter((item) => item && typeof item === 'object'));

const getChecklistCounts = (visits) => {
  const counts = Object.fromEntries(STATUS_OPTIONS.map((status) => [status, 0]));
  visits.forEach((visit) => {
    getChecks(visit).forEach((item) => {
      if (Object.prototype.hasOwnProperty.call(counts, item.status)) counts[item.status] += 1;
    });
  });
  return counts;
};

const formatDate = (value) => {
  if (!value) return '—';
  const [year, month, day] = value.split('-');
  return year && month && day ? `${day}/${month}/${year}` : value;
};

const formatMonth = (value) => {
  const [year, month] = value.split('-').map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' });
};

function Filter({ label, value, onChange, children, type = 'select' }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm text-slate-400">{label}</span>
      {type === 'date'
        ? (
          <input
            type="date"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            className="min-h-11 w-full rounded-xl border-2 border-slate-700 bg-[#0f1715] px-3 py-2 text-slate-100"
          />
        )
        : (
          <select
            value={value}
            onChange={(event) => onChange(event.target.value)}
            className="min-h-11 w-full rounded-xl border-2 border-slate-700 bg-[#0f1715] px-3 py-2 text-slate-100"
          >
            {children}
          </select>
        )}
    </label>
  );
}

function Metric({ label, value, tone = 'text-slate-100' }) {
  return (
    <div className="rounded-2xl border border-slate-700 bg-[#15201d] p-4">
      <p className="text-sm text-slate-400">{label}</p>
      <p className={`mt-2 text-3xl font-bold ${tone}`}>{value}</p>
    </div>
  );
}

function StatusChart({ counts, height = 220 }) {
  const data = STATUS_OPTIONS.map((status) => ({ name: status, value: counts[status] }));
  const total = data.reduce((sum, item) => sum + item.value, 0);

  if (!total) return <p className="py-12 text-center text-sm text-slate-400">Ainda não há respostas de checklist.</p>;

  return (
    <div className="relative" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius="52%" outerRadius="78%" paddingAngle={3}>
            {data.map((entry) => <Cell key={entry.name} fill={STATUS_COLORS[entry.name]} />)}
          </Pie>
          <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <strong className="text-2xl text-slate-100">{total}</strong>
        <span className="text-xs text-slate-400">respostas</span>
      </div>
    </div>
  );
}

function VisitDetails({ visit }) {
  const data = visit.data || {};
  const counts = getChecklistCounts([visit]);
  const inventory = (Array.isArray(data.inventario) ? data.inventario : [])
    .filter((item) => item && Object.values(item).some((value) => String(value || '').trim()));

  return (
    <div className="space-y-3">
      <Card>
        <CardTitle>Resumo da visita</CardTitle>
        <div className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <p><span className="text-slate-400">Unidade / Setor:</span><br />{data.unidade || '—'}</p>
          <p><span className="text-slate-400">Data:</span><br />{formatDate(data.data)}</p>
          <p><span className="text-slate-400">Técnico:</span><br />{data.tecnico || '—'}</p>
          <p><span className="text-slate-400">Responsável:</span><br />{data.responsavelUnidade || '—'}</p>
        </div>
        {data.endereco && <p className="mt-3 text-sm"><span className="text-slate-400">Endereço:</span> {data.endereco}</p>}
        <p className="mt-3 text-sm text-slate-400">
          Horário: {[data.horaInicio, data.horaFim].filter(Boolean).join(' – ') || '—'}
        </p>
      </Card>

      <div className="grid gap-3 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardTitle>Status das verificações</CardTitle>
          <StatusChart counts={counts} height={230} />
          <div className="flex flex-wrap justify-center gap-3 text-xs">
            {STATUS_OPTIONS.map((status) => (
              <span className="flex items-center gap-1.5" key={status}>
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: STATUS_COLORS[status] }} />
                {status}: {counts[status]}
              </span>
            ))}
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <CardTitle>Inventário ({inventory.length})</CardTitle>
          {inventory.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                <thead className="text-slate-400">
                  <tr>{['Tipo', 'ID Patrimônio', 'Marca / Modelo', 'Nº Série', 'Local / Setor', 'Status'].map((label) => (
                    <th className="border-b border-slate-700 px-2 py-2" key={label}>{label}</th>
                  ))}</tr>
                </thead>
                <tbody>
                  {inventory.map((item, index) => (
                    <tr className="border-b border-slate-800" key={`${item.patrimonio || item.tipo}-${index}`}>
                      <td className="px-2 py-2">{item.tipo || '—'}</td>
                      <td className="px-2 py-2">{item.patrimonio || item.idPatrimonio || '—'}</td>
                      <td className="px-2 py-2">{item.marcaModelo || '—'}</td>
                      <td className="px-2 py-2">{item.numeroSerie || '—'}</td>
                      <td className="px-2 py-2">{item.localSetor || '—'}</td>
                      <td className="px-2 py-2">{item.status || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="text-sm text-slate-400">Nenhum equipamento informado.</p>}
        </Card>
      </div>

      {CHECKLIST_SECTIONS.map((section) => (
        <Card key={section.id}>
          <CardTitle>{section.number}. {section.title}</CardTitle>
          <div className="divide-y divide-slate-800">
            {section.items.map((item) => {
              const answer = data.checklists?.[section.id]?.[item.id] || {};
              return (
                <div className="grid gap-2 py-3 sm:grid-cols-[1fr_auto]" key={item.id}>
                  <div>
                    <strong className="text-sm">{item.label}</strong>
                    {answer.observacoes && <p className="mt-1 whitespace-pre-wrap text-sm text-slate-400">{answer.observacoes}</p>}
                  </div>
                  <span className={`h-fit rounded-full px-3 py-1 text-xs font-semibold ${
                    answer.status === 'Pendente'
                      ? 'bg-amber-900/50 text-amber-200'
                      : answer.status === 'OK'
                        ? 'bg-blue-900/50 text-blue-200'
                        : answer.status === 'N/A'
                          ? 'bg-slate-700 text-slate-200'
                          : 'bg-slate-800 text-slate-400'
                  }`}>
                    {answer.status || 'Sem resposta'}
                  </span>
                </div>
              );
            })}
          </div>
        </Card>
      ))}

      {data.pendencias && (
        <Card>
          <CardTitle>Pendências, ações corretivas e recomendações</CardTitle>
          <p className="whitespace-pre-wrap text-sm text-slate-200">{data.pendencias}</p>
        </Card>
      )}
    </div>
  );
}

export default function Dashboard({ visits }) {
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [unit, setUnit] = useState('');
  const [technician, setTechnician] = useState('');
  const [selectedId, setSelectedId] = useState('');

  const newVisits = useMemo(() => visits.filter(isNewVisit), [visits]);
  const units = useMemo(() => [...new Set(newVisits.map((visit) => visit.data.unidade).filter(Boolean))].sort(), [newVisits]);
  const technicians = useMemo(() => [...new Set(newVisits.map((visit) => visit.data.tecnico).filter(Boolean))].sort(), [newVisits]);

  const filteredVisits = useMemo(() => newVisits.filter((visit) => {
    const visitDate = visit.data.data || '';
    if ((dateFrom || dateTo) && !visitDate) return false;
    return (!dateFrom || visitDate >= dateFrom)
      && (!dateTo || visitDate <= dateTo)
      && (!unit || visit.data.unidade === unit)
      && (!technician || visit.data.tecnico === technician);
  }), [newVisits, dateFrom, dateTo, unit, technician]);

  useEffect(() => {
    if (!filteredVisits.some((visit) => String(visit.id) === selectedId)) {
      setSelectedId(String(filteredVisits[0]?.id || ''));
    }
  }, [filteredVisits, selectedId]);

  const statusCounts = useMemo(() => getChecklistCounts(filteredVisits), [filteredVisits]);
  const pendingVisitCount = useMemo(() => filteredVisits.filter((visit) =>
    getChecks(visit).some((item) => item.status === 'Pendente')
    || Boolean(visit.data.pendencias?.trim())).length, [filteredVisits]);
  const inventoryCount = useMemo(() => filteredVisits.reduce((sum, visit) =>
    sum + (Array.isArray(visit.data.inventario)
      ? visit.data.inventario.filter((item) => item && Object.values(item).some((value) => String(value || '').trim())).length
      : 0), 0), [filteredVisits]);

  const monthlyData = useMemo(() => {
    const grouped = new Map();
    filteredVisits.forEach((visit) => {
      if (!visit.data.data) return;
      const month = visit.data.data.slice(0, 7);
      grouped.set(month, (grouped.get(month) || 0) + 1);
    });
    return [...grouped.entries()]
      .sort(([first], [second]) => first.localeCompare(second))
      .slice(-12)
      .map(([month, count]) => ({ month: formatMonth(month), count }));
  }, [filteredVisits]);

  const unitData = useMemo(() => {
    const grouped = new Map();
    filteredVisits.forEach((visit) => {
      const name = visit.data.unidade || 'Sem unidade';
      grouped.set(name, (grouped.get(name) || 0) + 1);
    });
    return [...grouped.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((first, second) => second.count - first.count)
      .slice(0, 8);
  }, [filteredVisits]);

  const selectedVisit = filteredVisits.find((visit) => String(visit.id) === selectedId);

  if (!newVisits.length) {
    return (
      <Card>
        <CardTitle>Dashboard</CardTitle>
        <p className="text-slate-400">Ainda não há ordens de serviço no novo padrão para exibir.</p>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      <Card>
        <CardTitle>Dashboard de ordens de serviço</CardTitle>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Filter label="De" type="date" value={dateFrom} onChange={setDateFrom} />
          <Filter label="Até" type="date" value={dateTo} onChange={setDateTo} />
          <Filter label="Unidade / Setor" value={unit} onChange={setUnit}>
            <option value="">Todas</option>
            {units.map((name) => <option key={name}>{name}</option>)}
          </Filter>
          <Filter label="Técnico" value={technician} onChange={setTechnician}>
            <option value="">Todos</option>
            {technicians.map((name) => <option key={name}>{name}</option>)}
          </Filter>
        </div>
      </Card>

      {!filteredVisits.length ? (
        <Card><p className="text-slate-400">Nenhuma OS corresponde aos filtros selecionados.</p></Card>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Metric label="Ordens de serviço" value={filteredVisits.length} />
            <Metric label="OS com pendências" value={pendingVisitCount} tone="text-amber-300" />
            <Metric label="Equipamentos inventariados" value={inventoryCount} tone="text-blue-300" />
            <Metric label="Respostas pendentes" value={statusCounts.Pendente} tone="text-amber-300" />
          </div>

          <div className="grid gap-3 lg:grid-cols-2">
            <Card>
              <CardTitle>Visitas por mês</CardTitle>
              {monthlyData.length ? (
                <ResponsiveContainer width="100%" height={260}>
                  <LineChart data={monthlyData} margin={{ top: 8, right: 12, left: -18, bottom: 4 }}>
                    <CartesianGrid stroke="#334155" strokeDasharray="3 3" />
                    <XAxis dataKey="month" stroke="#94a3b8" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} stroke="#94a3b8" tick={{ fontSize: 12 }} />
                    <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                    <Line type="monotone" dataKey="count" name="Visitas" stroke="#92bd35" strokeWidth={3} dot={{ fill: '#92bd35' }} />
                  </LineChart>
                </ResponsiveContainer>
              ) : <p className="py-12 text-center text-sm text-slate-400">Sem datas para agrupar.</p>}
            </Card>
            <Card>
              <CardTitle>Status dos checklists</CardTitle>
              <div className="grid items-center gap-2 sm:grid-cols-2">
                <StatusChart counts={statusCounts} height={250} />
                <div className="space-y-3 text-sm">
                  {STATUS_OPTIONS.map((status) => (
                    <p className="flex items-center justify-between gap-3" key={status}>
                      <span className="flex items-center gap-2">
                        <span className="h-3 w-3 rounded-full" style={{ backgroundColor: STATUS_COLORS[status] }} />
                        {status}
                      </span>
                      <strong>{statusCounts[status]}</strong>
                    </p>
                  ))}
                </div>
              </div>
            </Card>
            <Card className="lg:col-span-2">
              <CardTitle>Visitas por unidade (principais 8)</CardTitle>
              {unitData.length ? (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={unitData} margin={{ top: 8, right: 12, left: -18, bottom: 38 }}>
                    <CartesianGrid stroke="#334155" strokeDasharray="3 3" />
                    <XAxis dataKey="name" stroke="#94a3b8" interval={0} angle={-20} textAnchor="end" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} stroke="#94a3b8" tick={{ fontSize: 12 }} />
                    <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                    <Bar dataKey="count" name="Visitas" fill="#3264a1" radius={[5, 5, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : <p className="text-sm text-slate-400">Sem unidades para exibir.</p>}
            </Card>
          </div>

          <Card>
            <CardTitle>Ordens de serviço no período ({filteredVisits.length})</CardTitle>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] border-collapse text-left text-sm">
                <thead className="text-slate-400">
                  <tr>{['Data', 'Unidade / Setor', 'Técnico', 'Pendentes', ''].map((label, index) => (
                    <th className="border-b border-slate-700 px-2 py-2" key={`${label}-${index}`}>{label}</th>
                  ))}</tr>
                </thead>
                <tbody>
                  {filteredVisits.map((visit) => {
                    const hasPending = getChecks(visit).some((item) => item.status === 'Pendente')
                      || Boolean(visit.data.pendencias?.trim());
                    return (
                      <tr className="border-b border-slate-800" key={visit.id}>
                        <td className="px-2 py-3">{formatDate(visit.data.data)}</td>
                        <td className="px-2 py-3">{visit.data.unidade || '—'}</td>
                        <td className="px-2 py-3">{visit.data.tecnico || '—'}</td>
                        <td className="px-2 py-3">{hasPending ? 'Sim' : 'Não'}</td>
                        <td className="px-2 py-3">
                          <button
                            type="button"
                            className="rounded-lg border border-blue-700 px-3 py-2 font-semibold text-blue-200 hover:bg-blue-950"
                            onClick={() => setSelectedId(String(visit.id))}
                          >
                            Ver detalhes
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          {selectedVisit && (
            <div>
              <h2 className="mb-3 text-xl font-bold text-slate-100">Detalhamento da OS</h2>
              <VisitDetails visit={selectedVisit} />
            </div>
          )}
        </>
      )}
    </div>
  );
}
