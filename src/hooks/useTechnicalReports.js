import { useCallback, useEffect, useState } from 'react';
import { technicalReportsApi } from '../lib/storage.js';

export function useTechnicalReports(enabled = true, canViewAllReports = false) {
  const [reports, setReports] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const reload = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    try {
      setReports(await technicalReportsApi.list(canViewAllReports));
      setError('');
    } catch (err) {
      setError(err.message || 'Não foi possível carregar os relatórios técnicos.');
    } finally {
      setLoading(false);
    }
  }, [enabled, canViewAllReports]);
  useEffect(() => { reload(); }, [reload]);

  const save = async (report) => {
    await technicalReportsApi.save(report);
    await reload();
  };
  const remove = async (id, ownerId) => {
    await technicalReportsApi.remove(id, ownerId);
    await reload();
  };
  const approve = async (id, ownerId, managerSignature) => {
    await technicalReportsApi.approve(id, ownerId, managerSignature);
    await reload();
  };
  const requestChanges = async (id, ownerId, feedback) => {
    await technicalReportsApi.requestChanges(id, ownerId, feedback);
    await reload();
  };
  const hydrate = (report) => technicalReportsApi.hydrate(report);
  return { reports, save, remove, hydrate, approve, requestChanges, reload, error, loading };
}

export function useTechnicalReportSummary(enabled = true) {
  const [summary, setSummary] = useState({ pending: 0, approved: 0 });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const reload = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    try {
      setSummary(await technicalReportsApi.summary());
      setError('');
    } catch (err) {
      setError(err.message || 'Não foi possível carregar o resumo dos relatórios técnicos.');
    } finally {
      setLoading(false);
    }
  }, [enabled]);
  useEffect(() => { reload(); }, [reload]);

  return { summary, error, loading, reload };
}
