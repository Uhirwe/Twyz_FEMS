import { useEffect, useState } from 'react';
import { Plus, X, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { inspectionApi, extinguisherApi, userApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Pagination from '../components/Pagination';
import { FieldError, fieldClass } from '../components/FieldError';
import { validateInspection, hasErrors } from '../utils/validation';

export default function Inspections() {
  const { user, hasRole } = useAuth();
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [updateModal, setUpdateModal] = useState(null);
  const [extinguishers, setExtinguishers] = useState([]);
  const [inspectors, setInspectors] = useState([]);
  const [form, setForm] = useState({ extinguisherId: '', inspectorId: '', scheduledDate: '', scheduledTime: '10:00', notes: '' });
  const [updateForm, setUpdateForm] = useState({ status: 'completed', notes: '', completedDate: '' });
  const [formErrors, setFormErrors] = useState({});
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await inspectionApi.list({ page, limit: 10, status: statusFilter });
      setItems(data.data);
      setPagination(data.pagination);
    } catch {
      toast.error('Failed to load inspections.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [page, statusFilter]);

  const openSchedule = async () => {
    try {
      const ext = await extinguisherApi.list({ limit: 100 });
      setExtinguishers(ext.data.data);
      if (hasRole('admin')) {
        const users = await userApi.list({ role: 'inspector', limit: 50 });
        setInspectors(users.data.data);
      } else {
        setInspectors([]);
      }
      setForm({ extinguisherId: '', inspectorId: '', scheduledDate: '', scheduledTime: '10:00', notes: '' });
      setFormErrors({});
      setModalOpen(true);
    } catch {
      toast.error('Failed to load form data.');
    }
  };

  const handleFormChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (formErrors[field]) {
      setFormErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const role = user?.role || 'admin';
    const validationErrors = validateInspection(form, role);
    if (hasErrors(validationErrors)) {
      setFormErrors(validationErrors);
      toast.error('Validation failed. Please check the form.');
      return;
    }
    try {
      const payload = hasRole('user')
        ? { extinguisherId: form.extinguisherId, notes: form.notes }
        : form;
      await inspectionApi.create(payload);
      toast.success(hasRole('user') ? 'Inspection request submitted.' : 'Inspection scheduled successfully.');
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || err.response?.data?.error || 'Failed to submit inspection.');
    }
  };

  const openUpdate = (item) => {
    setUpdateModal(item);
    setUpdateForm({
      status: item.status === 'upcoming' ? 'completed' : item.status,
      notes: item.notes || '',
      completedDate: new Date().toISOString().slice(0, 10),
    });
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      await inspectionApi.update(updateModal.id, updateForm);
      toast.success('Inspection updated successfully.');
      setUpdateModal(null);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || err.response?.data?.error || 'Failed to update inspection.');
    }
  };

  const statusColors = {
    pending: 'bg-yellow-100 text-yellow-700',
    completed: 'bg-green-100 text-green-700',
    cancelled: 'bg-slate-100 text-slate-600',
    upcoming: 'bg-blue-100 text-blue-700',
  };

  const canCreate = hasRole('admin', 'user');
  const canUpdate = hasRole('admin', 'inspector');

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold">Inspections</h1>
          <p className="text-slate-500">
            {hasRole('admin')
              ? 'Assign and track fire extinguisher inspections'
              : hasRole('inspector')
                ? 'Perform inspections on assigned extinguishers'
                : 'Request inspections for extinguishers'}
          </p>
        </div>
        {canCreate && (
          <button onClick={openSchedule} className="btn-primary">
            <Plus className="h-4 w-4" />
            {hasRole('user') ? 'Request Inspection' : 'Schedule Inspection'}
          </button>
        )}
      </div>

      <div className="card">
        <div className="mb-4">
          <select className="input-field sm:w-48" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="upcoming">Upcoming</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-slate-500">
                <th className="pb-3 font-medium">Serial</th>
                <th className="pb-3 font-medium">Location</th>
                <th className="pb-3 font-medium">Inspector</th>
                <th className="pb-3 font-medium">Date</th>
                <th className="pb-3 font-medium">Time</th>
                <th className="pb-3 font-medium">Status</th>
                {canUpdate && <th className="pb-3 font-medium">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={canUpdate ? 7 : 6} className="py-8 text-center text-slate-400">Loading...</td></tr>
              ) : items.length === 0 ? (
                <tr><td colSpan={canUpdate ? 7 : 6} className="py-8 text-center text-slate-400">No records found</td></tr>
              ) : items.map((item) => (
                <tr key={item.id} className="border-b border-slate-50">
                  <td className="py-3 font-medium">{item.serialNumber}</td>
                  <td className="py-3">{item.location}</td>
                  <td className="py-3">{item.inspectorName}</td>
                  <td className="py-3">{item.scheduledDate?.split('T')[0]}</td>
                  <td className="py-3">{item.scheduledTime?.slice(0, 5)}</td>
                  <td className="py-3">
                    <span className={`rounded-lg px-2 py-1 text-xs font-medium capitalize ${statusColors[item.status]}`}>
                      {item.status}
                    </span>
                  </td>
                  {canUpdate && (
                    <td className="py-3">
                      {['upcoming', 'pending'].includes(item.status) && (
                        <button
                          onClick={() => openUpdate(item)}
                          className="rounded-lg p-2 text-slate-400 hover:bg-green-50 hover:text-green-600"
                          title="Update inspection"
                        >
                          <CheckCircle className="h-4 w-4" />
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination pagination={pagination} onPageChange={setPage} />
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">
                {hasRole('user') ? 'Request Inspection' : 'Schedule Inspection'}
              </h2>
              <button onClick={() => setModalOpen(false)}><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <label className="mb-1 block text-sm font-medium">Extinguisher</label>
                <select className={`input-field ${fieldClass(formErrors.extinguisherId)}`} value={form.extinguisherId} onChange={(e) => handleFormChange('extinguisherId', e.target.value)}>
                  <option value="">Select extinguisher</option>
                  {extinguishers.map((e) => (
                    <option key={e.id} value={e.id}>{e.serialNumber} - {e.location}</option>
                  ))}
                </select>
                <FieldError error={formErrors.extinguisherId} />
              </div>
              {hasRole('admin') && (
                <>
                  <div>
                    <label className="mb-1 block text-sm font-medium">Inspector</label>
                    <select className={`input-field ${fieldClass(formErrors.inspectorId)}`} value={form.inspectorId} onChange={(e) => handleFormChange('inspectorId', e.target.value)}>
                      <option value="">Select inspector</option>
                      {inspectors.map((i) => (
                        <option key={i.id} value={i.id}>{i.firstName} {i.lastName}</option>
                      ))}
                    </select>
                    <FieldError error={formErrors.inspectorId} />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-sm font-medium">Date</label>
                      <input type="date" className={`input-field ${fieldClass(formErrors.scheduledDate)}`} value={form.scheduledDate} onChange={(e) => handleFormChange('scheduledDate', e.target.value)} />
                      <FieldError error={formErrors.scheduledDate} />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium">Time</label>
                      <input type="time" className={`input-field ${fieldClass(formErrors.scheduledTime)}`} value={form.scheduledTime} onChange={(e) => handleFormChange('scheduledTime', e.target.value)} />
                      <FieldError error={formErrors.scheduledTime} />
                    </div>
                  </div>
                </>
              )}
              <div>
                <label className="mb-1 block text-sm font-medium">{hasRole('user') ? 'Request details' : 'Notes'}</label>
                <textarea className={`input-field ${fieldClass(formErrors.notes)}`} rows={3} value={form.notes} onChange={(e) => handleFormChange('notes', e.target.value)} />
                <FieldError error={formErrors.notes} />
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" className="btn-primary flex-1">{hasRole('user') ? 'Submit Request' : 'Schedule'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {updateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Update Inspection</h2>
              <button onClick={() => setUpdateModal(null)}><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <form onSubmit={handleUpdate} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium">Status</label>
                <select className="input-field" value={updateForm.status} onChange={(e) => setUpdateForm((p) => ({ ...p, status: e.target.value }))}>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                  <option value="upcoming">Upcoming</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Completed Date</label>
                <input type="date" className="input-field" value={updateForm.completedDate} onChange={(e) => setUpdateForm((p) => ({ ...p, completedDate: e.target.value }))} />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Notes</label>
                <textarea className="input-field" rows={3} value={updateForm.notes} onChange={(e) => setUpdateForm((p) => ({ ...p, notes: e.target.value }))} />
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setUpdateModal(null)} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" className="btn-primary flex-1">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
