import { useEffect, useState } from 'react';
import { ScrollText, Mail, Shield, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { logApi } from '../services/api';
import Pagination from '../components/Pagination';

const tabs = [
  { id: 'audit', label: 'Audit Logs', icon: ScrollText },
  { id: 'email', label: 'Email Logs', icon: Mail },
];

const actionBadge = {
  CREATE: 'bg-green-100 text-green-700',
  UPDATE: 'bg-blue-100 text-blue-700',
  DELETE: 'bg-red-100 text-red-700',
  LOGIN: 'bg-purple-100 text-purple-700',
  LOGOUT: 'bg-slate-100 text-slate-700',
  PASSWORD_CHANGE: 'bg-amber-100 text-amber-700',
  PASSWORD_RESET: 'bg-amber-100 text-amber-700',
  INSPECTION: 'bg-cyan-100 text-cyan-700',
  MAINTENANCE: 'bg-orange-100 text-orange-700',
  REPORT: 'bg-indigo-100 text-indigo-700',
};

const statusBadge = {
  sent: 'bg-green-100 text-green-700',
  failed: 'bg-red-100 text-red-700',
  pending: 'bg-yellow-100 text-yellow-700',
};

export default function SystemLogs() {
  const [activeTab, setActiveTab] = useState('audit');
  const [auditLogs, setAuditLogs] = useState({ data: [], pagination: null });
  const [emailLogs, setEmailLogs] = useState({ data: [], pagination: null });
  const [auditPage, setAuditPage] = useState(1);
  const [emailPage, setEmailPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        if (activeTab === 'audit') {
          const res = await logApi.auditLogs({ page: auditPage, limit: 15 });
          setAuditLogs({ data: res.data.data, pagination: res.data.pagination });
        } else {
          const res = await logApi.emailLogs({ page: emailPage, limit: 15 });
          setEmailLogs({ data: res.data.data, pagination: res.data.pagination });
        }
      } catch {
        toast.error('Failed to load system logs.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [activeTab, auditPage, emailPage]);

  const filteredAudit = auditLogs.data.filter((log) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      log.action?.toLowerCase().includes(q) ||
      log.entity_type?.toLowerCase().includes(q) ||
      log.user_name?.toLowerCase().includes(q) ||
      log.ip_address?.includes(q)
    );
  });

  const filteredEmail = emailLogs.data.filter((log) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      log.recipient?.toLowerCase().includes(q) ||
      log.subject?.toLowerCase().includes(q) ||
      log.status?.toLowerCase().includes(q)
    );
  });

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-1 flex items-center gap-2">
            <Shield className="h-6 w-6 text-flame-600" />
            <h1 className="font-display text-2xl font-bold">System Logs</h1>
          </div>
          <p className="text-slate-500">Audit trail and email delivery records for administrators</p>
        </div>
        <div className="relative max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            className="input-field pl-10"
            placeholder="Search logs..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="mb-6 flex gap-2">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => {
              setActiveTab(id);
              setSearch('');
            }}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition ${
              activeTab === id ? 'bg-flame-600 text-white shadow-lg shadow-flame-600/30' : 'bg-white text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-flame-200 border-t-flame-600" />
        </div>
      ) : activeTab === 'audit' ? (
        <div className="card overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Time</th>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Entity</th>
                  <th className="px-4 py-3">IP Address</th>
                </tr>
              </thead>
              <tbody>
                {filteredAudit.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                      No audit logs found.
                    </td>
                  </tr>
                ) : (
                  filteredAudit.map((log) => (
                    <tr key={log.id} className="border-b border-slate-50 hover:bg-slate-50/50">
                      <td className="whitespace-nowrap px-4 py-3 text-slate-500">
                        {new Date(log.created_at).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 font-medium">{log.user_name || 'System'}</td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${actionBadge[log.action] || 'bg-slate-100 text-slate-700'}`}>
                          {log.action}
                        </span>
                      </td>
                      <td className="px-4 py-3 capitalize text-slate-600">
                        {log.entity_type?.replace(/_/g, ' ')}
                        {log.entity_id ? ` · ${log.entity_id.slice(0, 8)}…` : ''}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-400">{log.ip_address || '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="border-t border-slate-100 p-4">
            <Pagination pagination={auditLogs.pagination} onPageChange={setAuditPage} />
          </div>
        </div>
      ) : (
        <div className="card overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Time</th>
                  <th className="px-4 py-3">Recipient</th>
                  <th className="px-4 py-3">Subject</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Error</th>
                </tr>
              </thead>
              <tbody>
                {filteredEmail.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                      No email logs found.
                    </td>
                  </tr>
                ) : (
                  filteredEmail.map((log) => (
                    <tr key={log.id} className="border-b border-slate-50 hover:bg-slate-50/50">
                      <td className="whitespace-nowrap px-4 py-3 text-slate-500">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 font-medium">{log.recipient}</td>
                      <td className="max-w-xs truncate px-4 py-3 text-slate-600">{log.subject}</td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${statusBadge[log.status] || 'bg-slate-100 text-slate-700'}`}>
                          {log.status}
                        </span>
                      </td>
                      <td className="max-w-xs truncate px-4 py-3 text-xs text-red-500">
                        {log.errorMessage || '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="border-t border-slate-100 p-4">
            <Pagination pagination={emailLogs.pagination} onPageChange={setEmailPage} />
          </div>
        </div>
      )}
    </div>
  );
}
