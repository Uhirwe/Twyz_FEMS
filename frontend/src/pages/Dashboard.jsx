import { useEffect, useState } from 'react';
import { Flame, ClipboardCheck, AlertTriangle, Wrench, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import { extinguisherApi, inspectionApi, reportApi } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function Dashboard() {
  const { user, hasRole } = useAuth();
  const [stats, setStats] = useState({ extinguishers: 0, upcoming: 0, expired: 0, maintenance: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [ext, insp, expired] = await Promise.all([
          extinguisherApi.list({ limit: 1 }),
          inspectionApi.list({ status: 'upcoming', limit: 1 }),
          reportApi.expired(),
        ]);
        setStats({
          extinguishers: ext.data.pagination?.total || 0,
          upcoming: insp.data.pagination?.total || 0,
          expired: expired.data.data?.expiredCount || 0,
          maintenance: expired.data.data?.expiringSoonCount || 0,
        });
      } catch {
        /* ignore */
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const cards = [
    { label: 'Total Extinguishers', value: stats.extinguishers, icon: Flame, color: 'from-flame-500 to-flame-600', link: '/extinguishers' },
    { label: 'Upcoming Inspections', value: stats.upcoming, icon: ClipboardCheck, color: 'from-blue-500 to-blue-600', link: '/inspections' },
    { label: 'Expired Units', value: stats.expired, icon: AlertTriangle, color: 'from-red-500 to-red-600', link: hasRole('admin', 'inspector') ? '/reports' : '/extinguishers' },
    { label: 'Expiring Soon', value: stats.maintenance, icon: Wrench, color: 'from-amber-500 to-amber-600', link: hasRole('admin', 'inspector') ? '/reports' : '/extinguishers' },
  ];

  return (
    <div>
      <div className="mb-8">
        <h1 className="font-display text-2xl font-bold text-slate-900 lg:text-3xl">
          Dashboard
        </h1>
        <p className="mt-1 text-slate-500">
          Hello {user?.firstName}, here's your fire safety overview
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(({ label, value, icon: Icon, color, link }) => (
          <Link key={label} to={link} className="stat-card group transition hover:shadow-glow">
            <div className={`absolute -right-4 -top-4 h-24 w-24 rounded-full bg-gradient-to-br ${color} opacity-10 transition group-hover:opacity-20`} />
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">{label}</p>
                <p className="mt-2 font-display text-3xl font-bold text-slate-900">
                  {loading ? '—' : value}
                </p>
              </div>
              <div className={`rounded-xl bg-gradient-to-br ${color} p-3 text-white shadow-lg`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
          </Link>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <div className="card">
          <div className="mb-4 flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-flame-600" />
            <h2 className="font-display font-bold">Quick Actions</h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {hasRole('admin') && (
              <Link to="/extinguishers" className="rounded-xl border border-slate-100 p-4 transition hover:border-flame-200 hover:bg-flame-50">
                <Flame className="mb-2 h-5 w-5 text-flame-600" />
                <p className="font-medium">Manage Extinguishers</p>
                <p className="text-xs text-slate-500">Register and manage units</p>
              </Link>
            )}
            {(hasRole('admin') || hasRole('user')) && (
              <Link to="/inspections" className="rounded-xl border border-slate-100 p-4 transition hover:border-blue-200 hover:bg-blue-50">
                <ClipboardCheck className="mb-2 h-5 w-5 text-blue-600" />
                <p className="font-medium">{hasRole('user') ? 'Request Inspection' : 'Schedule Inspection'}</p>
                <p className="text-xs text-slate-500">{hasRole('user') ? 'Submit an inspection request' : 'Assign inspectors to units'}</p>
              </Link>
            )}
            {hasRole('inspector') && (
              <Link to="/inspections" className="rounded-xl border border-slate-100 p-4 transition hover:border-blue-200 hover:bg-blue-50">
                <ClipboardCheck className="mb-2 h-5 w-5 text-blue-600" />
                <p className="font-medium">My Inspections</p>
                <p className="text-xs text-slate-500">View and complete assigned checks</p>
              </Link>
            )}
            {!hasRole('user') && (
              <Link to="/extinguishers" className="rounded-xl border border-slate-100 p-4 transition hover:border-flame-200 hover:bg-flame-50">
                <Flame className="mb-2 h-5 w-5 text-flame-600" />
                <p className="font-medium">View Extinguishers</p>
                <p className="text-xs text-slate-500">{hasRole('inspector') ? 'Assigned units only' : 'Browse inventory'}</p>
              </Link>
            )}
            {hasRole('admin', 'inspector') && (
              <>
                <Link to="/maintenance" className="rounded-xl border border-slate-100 p-4 transition hover:border-amber-200 hover:bg-amber-50">
                  <Wrench className="mb-2 h-5 w-5 text-amber-600" />
                  <p className="font-medium">Log Maintenance</p>
                  <p className="text-xs text-slate-500">Record service activities</p>
                </Link>
                <Link to="/reports" className="rounded-xl border border-slate-100 p-4 transition hover:border-green-200 hover:bg-green-50">
                  <TrendingUp className="mb-2 h-5 w-5 text-green-600" />
                  <p className="font-medium">View Reports</p>
                  <p className="text-xs text-slate-500">Analytics & exports</p>
                </Link>
              </>
            )}
          </div>
        </div>

        <div className="card bg-gradient-to-br from-slate-950 to-slate-900 text-white">
          <h2 className="font-display text-lg font-bold">Safety Reminder</h2>
          <p className="mt-3 text-sm text-slate-300">
            Regular inspection and maintenance of fire extinguishers is critical for workplace safety compliance. Ensure all units are checked before expiry dates.
          </p>
          <div className="mt-6 rounded-xl bg-white/10 p-4">
            <p className="text-xs uppercase tracking-wider text-flame-400">Your Role</p>
            <p className="mt-1 font-display text-xl font-bold capitalize">{user?.role}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
