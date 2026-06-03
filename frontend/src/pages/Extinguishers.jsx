import { useEffect, useState } from 'react';
import { Plus, Search, Pencil, Trash2, X, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { extinguisherApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import ConfirmDialog from '../components/ConfirmDialog';
import Pagination from '../components/Pagination';
import { FieldError, fieldClass } from '../components/FieldError';
import { validateExtinguisher, validateIssueReport, hasErrors } from '../utils/validation';

const emptyForm = {
  serialNumber: '',
  location: '',
  type: 'Water',
  size: '5 lbs',
  installationDate: '',
  expiryDate: '',
};

export default function Extinguishers() {
  const { hasRole } = useAuth();
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ types: [], sizes: [] });
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formErrors, setFormErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [issueModal, setIssueModal] = useState(null);
  const [issueDescription, setIssueDescription] = useState('');
  const [issueErrors, setIssueErrors] = useState({});

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await extinguisherApi.list({ page, limit: 10, search, type: typeFilter });
      setItems(data.data);
      setPagination(data.pagination);
    } catch {
      toast.error('Failed to load extinguishers.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    extinguisherApi.meta().then(({ data }) => setMeta(data.data)).catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [page, search, typeFilter]);

  const openCreate = () => {
    setEditId(null);
    setForm(emptyForm);
    setFormErrors({});
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditId(item.id);
    setForm({
      serialNumber: item.serialNumber,
      location: item.location,
      type: item.type,
      size: item.size,
      installationDate: item.installationDate?.split('T')[0] || item.installationDate,
      expiryDate: item.expiryDate?.split('T')[0] || item.expiryDate,
    });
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
    const validationErrors = validateExtinguisher(form);
    if (hasErrors(validationErrors)) {
      setFormErrors(validationErrors);
      toast.error('Validation failed. Please check the form.');
      return;
    }
    try {
      if (editId) {
        await extinguisherApi.update(editId, form);
        toast.success('Record updated successfully.');
      } else {
        await extinguisherApi.create(form);
        toast.success('Record created successfully.');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || err.response?.data?.error || 'Failed to save record.');
    }
  };

  const handleReportIssue = async (e) => {
    e.preventDefault();
    const validationErrors = validateIssueReport({ description: issueDescription });
    if (hasErrors(validationErrors)) {
      setIssueErrors(validationErrors);
      toast.error('Validation failed. Please check the form.');
      return;
    }
    try {
      await extinguisherApi.reportIssue(issueModal.id, { description: issueDescription.trim() });
      toast.success('Issue reported successfully.');
      setIssueModal(null);
      setIssueDescription('');
      setIssueErrors({});
    } catch (err) {
      toast.error(err.response?.data?.message || err.response?.data?.error || 'Failed to report issue.');
    }
  };

  const handleDelete = async () => {
    try {
      await extinguisherApi.delete(deleteId);
      toast.success('Record deleted successfully.');
      setDeleteId(null);
      load();
    } catch {
      toast.error('Failed to delete record.');
    }
  };

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold">Fire Extinguishers</h1>
          <p className="text-slate-500">
            {hasRole('admin')
              ? 'Manage your fire extinguisher inventory'
              : hasRole('inspector')
                ? 'View assigned extinguishers for inspection'
                : 'View extinguisher status and report issues'}
          </p>
        </div>
        {hasRole('admin') && (
          <button onClick={openCreate} className="btn-primary">
            <Plus className="h-4 w-4" /> Add Extinguisher
          </button>
        )}
      </div>

      <div className="card">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              className="input-field pl-10"
              placeholder="Search by serial or location..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
          <select
            className="input-field sm:w-48"
            value={typeFilter}
            onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }}
          >
            <option value="">All Types</option>
            {meta.types.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-slate-500">
                <th className="pb-3 font-medium">Serial</th>
                <th className="pb-3 font-medium">Location</th>
                <th className="pb-3 font-medium">Type</th>
                <th className="pb-3 font-medium">Size</th>
                <th className="pb-3 font-medium">Expiry</th>
                <th className="pb-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="py-8 text-center text-slate-400">Loading...</td></tr>
              ) : items.length === 0 ? (
                <tr><td colSpan={6} className="py-8 text-center text-slate-400">No records found</td></tr>
              ) : items.map((item) => (
                <tr key={item.id} className="border-b border-slate-50 hover:bg-slate-50/50">
                  <td className="py-3 font-medium">{item.serialNumber}</td>
                  <td className="py-3">{item.location}</td>
                  <td className="py-3"><span className="rounded-lg bg-slate-100 px-2 py-1 text-xs">{item.type}</span></td>
                  <td className="py-3">{item.size}</td>
                  <td className="py-3">
                    <span className={new Date(item.expiryDate) < new Date() ? 'text-red-600 font-medium' : ''}>
                      {item.expiryDate?.split('T')[0]}
                    </span>
                  </td>
                  <td className="py-3">
                    <div className="flex gap-2">
                      {hasRole('admin') && (
                        <button onClick={() => openEdit(item)} className="rounded-lg p-2 text-slate-400 hover:bg-blue-50 hover:text-blue-600">
                          <Pencil className="h-4 w-4" />
                        </button>
                      )}
                      {hasRole('admin') && (
                        <button onClick={() => setDeleteId(item.id)} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                      {hasRole('user') && (
                        <button
                          onClick={() => {
                            setIssueModal(item);
                            setIssueDescription('');
                            setIssueErrors({});
                          }}
                          className="rounded-lg p-2 text-slate-400 hover:bg-amber-50 hover:text-amber-600"
                          title="Report issue"
                        >
                          <AlertCircle className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </td>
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
              <h2 className="font-display text-lg font-bold">{editId ? 'Edit' : 'Register'} Extinguisher</h2>
              <button onClick={() => setModalOpen(false)}><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-sm font-medium">Serial Number</label>
                  <input className={`input-field ${fieldClass(formErrors.serialNumber)}`} value={form.serialNumber} onChange={(e) => handleFormChange('serialNumber', e.target.value)} />
                  <FieldError error={formErrors.serialNumber} />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-sm font-medium">Location</label>
                  <input className={`input-field ${fieldClass(formErrors.location)}`} value={form.location} onChange={(e) => handleFormChange('location', e.target.value)} />
                  <FieldError error={formErrors.location} />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">Type</label>
                  <select className="input-field" value={form.type} onChange={(e) => handleFormChange('type', e.target.value)}>
                    {(meta.types.length ? meta.types : ['Water', 'CO2', 'Foam', 'Dry Chemical']).map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">Size</label>
                  <select className="input-field" value={form.size} onChange={(e) => handleFormChange('size', e.target.value)}>
                    {(meta.sizes.length ? meta.sizes : ['2.5 lbs', '5 lbs', '9 lbs', '12 lbs']).map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">Installation Date</label>
                  <input type="date" className={`input-field ${fieldClass(formErrors.installationDate)}`} value={form.installationDate} onChange={(e) => handleFormChange('installationDate', e.target.value)} />
                  <FieldError error={formErrors.installationDate} />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">Expiry Date</label>
                  <input type="date" className={`input-field ${fieldClass(formErrors.expiryDate)}`} value={form.expiryDate} onChange={(e) => handleFormChange('expiryDate', e.target.value)} />
                  <FieldError error={formErrors.expiryDate} />
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" className="btn-primary flex-1">{editId ? 'Update' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {issueModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold">Report Issue</h2>
              <button onClick={() => setIssueModal(null)}><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            <p className="mb-4 text-sm text-slate-500">
              Extinguisher: <span className="font-medium text-slate-900">{issueModal.serialNumber} — {issueModal.location}</span>
            </p>
            <form onSubmit={handleReportIssue} className="space-y-4" noValidate>
              <div>
                <label className="mb-1 block text-sm font-medium">Describe the issue</label>
                <textarea
                  className={`input-field ${fieldClass(issueErrors.description)}`}
                  rows={4}
                  value={issueDescription}
                  onChange={(e) => {
                    setIssueDescription(e.target.value);
                    if (issueErrors.description) setIssueErrors({});
                  }}
                  placeholder="Describe the problem with this extinguisher..."
                />
                <FieldError error={issueErrors.description} />
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setIssueModal(null)} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" className="btn-primary flex-1">Submit Report</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!deleteId}
        title="Delete Record"
        message="Are you sure you want to delete this record?"
        onConfirm={handleDelete}
        onCancel={() => setDeleteId(null)}
        confirmText="Yes, Continue"
        danger
      />
    </div>
  );
}
