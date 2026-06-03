import { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { maintenanceApi, extinguisherApi } from '../services/api';
import Pagination from '../components/Pagination';
import { FieldError, fieldClass } from '../components/FieldError';
import { validateMaintenance, hasErrors } from '../utils/validation';

export default function Maintenance() {
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [extinguishers, setExtinguishers] = useState([]);
  const [form, setForm] = useState({ extinguisherId: '', actionTaken: '', dateOfAction: '', conditionsNoted: '' });
  const [formErrors, setFormErrors] = useState({});
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await maintenanceApi.list({ page, limit: 10 });
      setItems(data.data);
      setPagination(data.pagination);
    } catch {
      toast.error('Failed to load maintenance records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [page]);

  const openForm = async () => {
    const { data } = await extinguisherApi.list({ limit: 100 });
    setExtinguishers(data.data);
    setFormErrors({});
    setModalOpen(true);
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
    const validationErrors = validateMaintenance(form);
    if (hasErrors(validationErrors)) {
      setFormErrors(validationErrors);
      toast.error('Validation failed. Please check the form.');
      return;
    }
    try {
      await maintenanceApi.create(form);
      toast.success('Maintenance record added successfully.');
      setModalOpen(false);
      setForm({ extinguisherId: '', actionTaken: '', dateOfAction: '', conditionsNoted: '' });
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create record.');
    }
  };

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold">Maintenance Logging</h1>
          <p className="text-slate-500">Record maintenance activities and conditions</p>
        </div>
        <button onClick={openForm} className="btn-primary">
          <Plus className="h-4 w-4" /> Log Maintenance
        </button>
      </div>

      <div className="card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-slate-500">
                <th className="pb-3 font-medium">Serial</th>
                <th className="pb-3 font-medium">Action Taken</th>
                <th className="pb-3 font-medium">Date</th>
                <th className="pb-3 font-medium">Inspector</th>
                <th className="pb-3 font-medium">Conditions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className="py-8 text-center text-slate-400">Loading...</td></tr>
              ) : items.map((item) => (
                <tr key={item.id} className="border-b border-slate-50">
                  <td className="py-3 font-medium">{item.serialNumber}</td>
                  <td className="py-3 max-w-xs truncate">{item.actionTaken}</td>
                  <td className="py-3">{item.dateOfAction?.split('T')[0]}</td>
                  <td className="py-3">{item.inspectorName}</td>
                  <td className="py-3 max-w-xs truncate text-slate-500">{item.conditionsNoted || '—'}</td>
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
              <h2 className="font-display text-lg font-bold">Log Maintenance</h2>
              <button onClick={() => setModalOpen(false)}><X className="h-5 w-5" /></button>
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
              <div>
                <label className="mb-1 block text-sm font-medium">Action Taken</label>
                <textarea className={`input-field ${fieldClass(formErrors.actionTaken)}`} rows={3} value={form.actionTaken} onChange={(e) => handleFormChange('actionTaken', e.target.value)} />
                <FieldError error={formErrors.actionTaken} />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Date of Action</label>
                <input type="date" className={`input-field ${fieldClass(formErrors.dateOfAction)}`} value={form.dateOfAction} onChange={(e) => handleFormChange('dateOfAction', e.target.value)} />
                <FieldError error={formErrors.dateOfAction} />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium">Conditions Noted</label>
                <textarea className="input-field" rows={2} value={form.conditionsNoted} onChange={(e) => setForm({ ...form, conditionsNoted: e.target.value })} />
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" className="btn-primary flex-1">Save Record</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
