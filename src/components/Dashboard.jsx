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

const getPendingItems = (visit) => {
  const data = visit.data || {};
  const items = CHECKLIST_SECTIONS.flatMap((section) => section.items.flatMap((item) => {
    const answer = data.checklists?.[section.id]?.[item.id] || {};
    return answer.status === 'Pendente'
      ? [{ section: section.title, label: item.label, details: answer.observacoes || '' }]
      : [];
  }));
  const notes = String(data.pendencias || data.pend || '').trim();
  if (notes) items.push({ section: 'Pendências, ações corretivas e recomendações', label: '', details: notes });
  return items;
};

const isPopulatedInventoryItem = (item) =>
  item && Object.values(item).some((value) => String(value || '').trim());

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

function TechnicalReportSummary({ summary, loading, error, isAdmin }) {
  return (
    <Card>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <CardTitle>Relatórios técnicos</CardTitle>
        <span className="text-sm text-slate-500">{isAdmin ? 'Toda a equipe' : 'Seus relatórios'}</span>
      </div>
      {error ? (
        <p role="alert" className="text-sm text-red-300">{error}</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          <Metric
            label="Aguardando aprovação"
            value={loading ? '…' : summary.pending}
            tone="text-amber-300"
          />
          <Metric
            label="Aprovados"
            value={loading ? '…' : summary.approved}
            tone="text-emerald-300"
          />
        </div>
      )}
    </Card>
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
    .filter(isPopulatedInventoryItem);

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

function InventoryDashboard({ visits }) {
  const inventoryByUnit = new Map();
  visits.forEach((visit) => {
    const inventory = (Array.isArray(visit.data.inventario) ? visit.data.inventario : [])
      .filter(isPopulatedInventoryItem);
    if (!inventory.length) return;

    const unitName = visit.data.unidade || 'Sem unidade';
    const unitItems = inventoryByUnit.get(unitName) || [];
    inventory.forEach((item, index) => unitItems.push({ visit, item, key: `${visit.id}-${index}` }));
    inventoryByUnit.set(unitName, unitItems);
  });
  const units = [...inventoryByUnit.entries()].sort(([first], [second]) => first.localeCompare(second, 'pt-BR'));
  const inventoryCount = units.reduce((sum, [, items]) => sum + items.length, 0);

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Metric label="Equipamentos inventariados" value={inventoryCount} tone="text-blue-300" />
        <Metric label="Unidades com inventário" value={units.length} />
      </div>
      {units.length ? units.map(([unitName, items]) => (
        <Card key={unitName}>
          <CardTitle>{unitName} · {items.length} {items.length === 1 ? 'equipamento' : 'equipamentos'}</CardTitle>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px] border-collapse text-left text-sm">
              <thead className="text-slate-400">
                <tr>{['Data da visita', 'Tipo', 'ID Patrimônio', 'Marca / Modelo', 'Nº Série', 'Local / Setor', 'IP', 'Status', 'Ação / Observações'].map((label) => (
                  <th className="border-b border-slate-700 px-2 py-2" key={label}>{label}</th>
                ))}</tr>
              </thead>
              <tbody>
                {items.map(({ visit, item, key }) => (
                  <tr className="border-b border-slate-800" key={key}>
                    <td className="px-2 py-2">{formatDate(visit.data.data)}</td>
                    <td className="px-2 py-2">{item.tipo || '—'}</td>
                    <td className="px-2 py-2">{item.patrimonio || item.idPatrimonio || '—'}</td>
                    <td className="px-2 py-2">{item.marcaModelo || '—'}</td>
                    <td className="px-2 py-2">{item.numeroSerie || '—'}</td>
                    <td className="px-2 py-2">{item.localSetor || '—'}</td>
                    <td className="px-2 py-2">{item.ip || '—'}</td>
                    <td className="px-2 py-2">{item.status || '—'}</td>
                    <td className="whitespace-pre-wrap px-2 py-2">{item.acaoObs || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )) : (
        <Card><p className="text-slate-400">Nenhum equipamento informado para os filtros selecionados.</p></Card>
      )}
    </div>
  );
}

function PendingDashboard({ visits }) {
  const pendingVisits = visits
    .map((visit) => ({ visit, items: getPendingItems(visit) }))
    .filter(({ items }) => items.length);
  const pendingCount = pendingVisits.reduce((sum, { items }) => sum + items.length, 0);

  return (
    <div className="space-y-3">
      <Metric label="Pendências para acompanhar" value={pendingCount} tone="text-amber-300" />
      {pendingVisits.length ? pendingVisits.map(({ visit, items }) => (
        <Card key={visit.id}>
          <CardTitle>
            {visit.data.unidade || 'Sem unidade'} · {formatDate(visit.data.data)}
          </CardTitle>
          <p className="mb-3 text-sm text-slate-400">Técnico: {visit.data.tecnico || '—'}</p>
          <div className="space-y-2">
            {items.map((item, index) => (
              <div className="rounded-xl border border-amber-900/70 bg-amber-950/20 p-3" key={`${item.section}-${item.label}-${index}`}>
                <p className="text-xs font-semibold uppercase tracking-wide text-amber-300">{item.section}</p>
                {item.label && <p className="mt-1 font-semibold text-slate-100">{item.label}</p>}
                <p className="mt-1 whitespace-pre-wrap text-sm text-slate-200">{item.details || 'Sem observações registradas.'}</p>
              </div>
            ))}
          </div>
        </Card>
      )) : (
        <Card><p className="text-slate-400">Nenhuma pendência para os filtros selecionados.</p></Card>
      )}
    </div>
  );
}

export default function Dashboard({
  visits,
  technicalReportSummary,
  technicalReportSummaryLoading,
  technicalReportSummaryError,
  isAdmin,
}) {
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [unit, setUnit] = useState('');
  const [technician, setTechnician] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [dashboardTab, setDashboardTab] = useState('overview');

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
    if (selectedId && !filteredVisits.some((visit) => String(visit.id) === selectedId)) {
      setSelectedId('');
    }
  }, [filteredVisits, selectedId]);

  const statusCounts = useMemo(() => getChecklistCounts(filteredVisits), [filteredVisits]);
  const pendingVisitCount = useMemo(() => filteredVisits.filter((visit) => getPendingItems(visit).length).length, [filteredVisits]);
  const inventoryCount = useMemo(() => filteredVisits.reduce((sum, visit) =>
    sum + (Array.isArray(visit.data.inventario)
      ? visit.data.inventario.filter(isPopulatedInventoryItem).length
      : 0), 0), [filteredVisits]);
  const pendingItemCount = useMemo(() => filteredVisits.reduce((sum, visit) =>
    sum + getPendingItems(visit).length, 0), [filteredVisits]);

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
      <div className="space-y-3">
        <TechnicalReportSummary
          summary={technicalReportSummary}
          loading={technicalReportSummaryLoading}
          error={technicalReportSummaryError}
          isAdmin={isAdmin}
        />
        <Card>
          <CardTitle>Dashboard</CardTitle>
          <p className="text-slate-400">Ainda não há ordens de serviço no novo padrão para exibir.</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <TechnicalReportSummary
        summary={technicalReportSummary}
        loading={technicalReportSummaryLoading}
        error={technicalReportSummaryError}
        isAdmin={isAdmin}
      />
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

      <nav className="flex flex-wrap gap-2" aria-label="Seções do dashboard" role="tablist">
        {[
          ['overview', 'Visão geral'],
          ['inventory', `Inventário (${inventoryCount})`],
          ['pending', `Pendências (${pendingItemCount})`],
        ].map(([id, label]) => (
          <button
            type="button"
            role="tab"
            aria-selected={dashboardTab === id}
            className={`min-h-11 rounded-xl border px-4 py-2 font-semibold transition ${
              dashboardTab === id
                ? 'border-emerald-500 bg-emerald-600 text-white'
                : 'border-slate-600 bg-[#1d2a26] text-slate-200 hover:bg-[#26352f]'
            }`}
            key={id}
            onClick={() => setDashboardTab(id)}
          >
            {label}
          </button>
        ))}
      </nav>

      {!filteredVisits.length ? (
        <Card><p className="text-slate-400">Nenhuma OS corresponde aos filtros selecionados.</p></Card>
      ) : dashboardTab === 'inventory' ? (
        <InventoryDashboard visits={filteredVisits} />
      ) : dashboardTab === 'pending' ? (
        <PendingDashboard visits={filteredVisits} />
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
                    const hasPending = getPendingItems(visit).length > 0;
                    const isSelected = String(visit.id) === selectedId;
                    return (
                      <tr className="border-b border-slate-800" key={visit.id}>
                        <td className="px-2 py-3">{formatDate(visit.data.data)}</td>
                        <td className="px-2 py-3">{visit.data.unidade || '—'}</td>
                        <td className="px-2 py-3">{visit.data.tecnico || '—'}</td>
                        <td className="px-2 py-3">{hasPending ? 'Sim' : 'Não'}</td>
                        <td className="px-2 py-3">
                          <button
                            type="button"
                            aria-expanded={isSelected}
                            aria-controls="visit-details"
                            className="rounded-lg border border-blue-700 px-3 py-2 font-semibold text-blue-200 hover:bg-blue-950"
                            onClick={() => setSelectedId(isSelected ? '' : String(visit.id))}
                          >
                            {isSelected ? 'Ocultar detalhes' : 'Ver detalhes'}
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
            <div id="visit-details">
              <h2 className="mb-3 text-xl font-bold text-slate-100">Detalhamento da OS</h2>
              <VisitDetails visit={selectedVisit} />
            </div>
          )}
        </>
      )}
    </div>
  );
}
