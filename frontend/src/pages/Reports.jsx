import { useEffect, useState } from 'react';
import { Download, BarChart3, AlertTriangle, ClipboardCheck, Wrench } from 'lucide-react';
import toast from 'react-hot-toast';
import { reportApi } from '../services/api';
import Pagination from '../components/Pagination';

export default function Reports() {
  const [period, setPeriod] = useState('daily');
  const [inventory, setInventory] = useState(null);
  const [inspections, setInspections] = useState(null);
  const [expired, setExpired] = useState(null);
  const [maintenance, setMaintenance] = useState({ data: [], pagination: null });
  const [maintPage, setMaintPage] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [inv, insp, exp, maint] = await Promise.all([
          reportApi.inventory(period),
          reportApi.inspections({ limit: 5 }),
          reportApi.expired(),
          reportApi.maintenance({ page: maintPage, limit: 5 }),
        ]);
        setInventory(inv.data.data);
        setInspections(insp.data.data);
        setExpired(exp.data.data);
        setMaintenance({ data: maint.data.data, pagination: maint.data.pagination });
      } catch {
        toast.error('Failed to load reports.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [period, maintPage]);

  const handleExport = async (format, report) => {
    try {
      const response = await reportApi.exportReport(format, report);
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${report}-report.${format}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success(`Report exported as ${format.toUpperCase()}.`);
    } catch {
      toast.error('Export failed.');
    }
  };

  if (loading) {
    return <div className="flex justify-center py-20"><div className="h-10 w-10 animate-spin rounded-full border-4 border-flame-200 border-t-flame-600" /></div>;
  }

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold">Reports Dashboard</h1>
          <p className="text-slate-500">Real-time analytics and exportable reports</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => handleExport('csv', 'inventory')} className="btn-secondary"><Download className="h-4 w-4" /> CSV</button>
          <button onClick={() => handleExport('pdf', 'inventory')} className="btn-primary"><Download className="h-4 w-4" /> PDF</button>
        </div>
      </div>

      <div className="mb-6 flex gap-2">
        {['daily', 'monthly', 'yearly'].map((p) => (
          <button
            key={p}
            onClick={() => setPeriod(p)}
            className={`rounded-xl px-4 py-2 text-sm font-medium capitalize transition ${
              period === p ? 'bg-flame-600 text-white' : 'bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            {p}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card">
          <div className="mb-4 flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-flame-600" />
            <h2 className="font-display font-bold">Inventory Report</h2>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-xl bg-flame-50 p-4">
              <p className="text-sm text-flame-600">Total in Stock</p>
              <p className="font-display text-3xl font-bold text-flame-700">{inventory?.totalInStock}</p>
            </div>
            <div className="rounded-xl bg-blue-50 p-4">
              <p className="text-sm text-blue-600">Added ({period})</p>
              <p className="font-display text-3xl font-bold text-blue-700">{inventory?.addedInPeriod}</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="h-5 w-5 text-blue-600" />
              <h2 className="font-display font-bold">Inspection Status</h2>
            </div>
            <div className="flex gap-2">
              <button onClick={() => handleExport('csv', 'inspections')} className="btn-secondary text-xs"><Download className="h-3 w-3" /> CSV</button>
              <button onClick={() => handleExport('pdf', 'inspections')} className="btn-secondary text-xs"><Download className="h-3 w-3" /> PDF</button>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl bg-yellow-50 p-3 text-center">
              <p className="text-2xl font-bold text-yellow-700">{inspections?.summary?.pending}</p>
              <p className="text-xs text-yellow-600">Pending</p>
            </div>
            <div className="rounded-xl bg-green-50 p-3 text-center">
              <p className="text-2xl font-bold text-green-700">{inspections?.summary?.completed}</p>
              <p className="text-xs text-green-600">Completed</p>
            </div>
            <div className="rounded-xl bg-blue-50 p-3 text-center">
              <p className="text-2xl font-bold text-blue-700">{inspections?.summary?.upcoming}</p>
              <p className="text-xs text-blue-600">Upcoming</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="mb-4 flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-red-600" />
            <h2 className="font-display font-bold">Expired Extinguishers</h2>
          </div>
          <p className="mb-3 text-sm text-slate-500">
            {expired?.expiredCount} expired · {expired?.expiringSoonCount} expiring within 90 days
          </p>
          <div className="max-h-48 space-y-2 overflow-y-auto">
            {expired?.expired?.slice(0, 5).map((e) => (
              <div key={e.id} className="flex justify-between rounded-lg bg-red-50 px-3 py-2 text-sm">
                <span className="font-medium">{e.serial_number}</span>
                <span className="text-red-600">{e.expiry_date?.split('T')[0]}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 flex gap-2">
            <button onClick={() => handleExport('csv', 'expired')} className="btn-secondary text-xs">Export CSV</button>
            <button onClick={() => handleExport('pdf', 'expired')} className="btn-secondary text-xs">Export PDF</button>
          </div>
        </div>

        <div className="card">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Wrench className="h-5 w-5 text-amber-600" />
              <h2 className="font-display font-bold">Maintenance History</h2>
            </div>
            <div className="flex gap-2">
              <button onClick={() => handleExport('csv', 'maintenance')} className="btn-secondary text-xs"><Download className="h-3 w-3" /> CSV</button>
              <button onClick={() => handleExport('pdf', 'maintenance')} className="btn-secondary text-xs"><Download className="h-3 w-3" /> PDF</button>
            </div>
          </div>
          <div className="space-y-2">
            {maintenance.data.map((m) => (
              <div key={m.id} className="rounded-lg border border-slate-100 p-3 text-sm">
                <div className="flex justify-between">
                  <span className="font-medium">{m.serial_number}</span>
                  <span className="text-slate-400">{m.date_of_action?.split('T')[0]}</span>
                </div>
                <p className="mt-1 text-slate-500">{m.action_taken}</p>
                <p className="text-xs text-slate-400">By: {m.inspector_name}</p>
              </div>
            ))}
          </div>
          <Pagination pagination={maintenance.pagination} onPageChange={setMaintPage} />
        </div>
      </div>
    </div>
  );
}
