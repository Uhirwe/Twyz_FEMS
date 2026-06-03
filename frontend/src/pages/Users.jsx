import { useEffect, useState } from 'react';
import { Search, Shield, UserPlus, X, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { userApi } from '../services/api';
import Pagination from '../components/Pagination';
import ConfirmDialog from '../components/ConfirmDialog';
import { FieldError, fieldClass } from '../components/FieldError';
import { validateStaffCreate, hasErrors } from '../utils/validation';

const emptyStaffForm = {
  firstName: '',
  lastName: '',
  email: '',
  password: '',
  confirmPassword: '',
};

const roleBadge = {
  admin: 'bg-purple-100 text-purple-700',
  inspector: 'bg-blue-100 text-blue-700',
  user: 'bg-slate-100 text-slate-700',
};

function StaffCreateModal({ open, title, roleLabel, onClose, onSubmit, loading }) {
  const [form, setForm] = useState(emptyStaffForm);
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(emptyStaffForm);
      setErrors({});
    }
  }, [open]);

  if (!open) return null;

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const validationErrors = validateStaffCreate(form);
    if (hasErrors(validationErrors)) {
      setErrors(validationErrors);
      toast.error('Validation failed. Please check the form.');
      return;
    }
    onSubmit({
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      email: form.email.trim(),
      password: form.password,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold">{title}</h2>
            <p className="text-sm text-slate-500">Role will be assigned as {roleLabel} by the system.</p>
          </div>
          <button type="button" onClick={onClose}><X className="h-5 w-5 text-slate-400" /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">First Name</label>
              <input className={`input-field ${fieldClass(errors.firstName)}`} value={form.firstName} onChange={(e) => handleChange('firstName', e.target.value)} />
              <FieldError error={errors.firstName} />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Last Name</label>
              <input className={`input-field ${fieldClass(errors.lastName)}`} value={form.lastName} onChange={(e) => handleChange('lastName', e.target.value)} />
              <FieldError error={errors.lastName} />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Email</label>
            <input type="email" className={`input-field ${fieldClass(errors.email)}`} value={form.email} onChange={(e) => handleChange('email', e.target.value)} />
            <FieldError error={errors.email} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">Password</label>
              <div className="relative">
                <input type={showPassword ? 'text' : 'password'} className={`input-field pr-10 ${fieldClass(errors.password)}`} value={form.password} onChange={(e) => handleChange('password', e.target.value)} />
                <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" onClick={() => setShowPassword(!showPassword)}>
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <FieldError error={errors.password} />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium">Confirm Password</label>
              <div className="relative">
                <input type={showConfirm ? 'text' : 'password'} className={`input-field pr-10 ${fieldClass(errors.confirmPassword)}`} value={form.confirmPassword} onChange={(e) => handleChange('confirmPassword', e.target.value)} />
                <button type="button" className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" onClick={() => setShowConfirm(!showConfirm)}>
                  {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <FieldError error={errors.confirmPassword} />
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={loading} className="btn-primary flex-1">{loading ? 'Creating...' : 'Create Account'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function Users() {
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [inspectorModal, setInspectorModal] = useState(false);
  const [adminModal, setAdminModal] = useState(false);
  const [creating, setCreating] = useState(false);
  const [deactivateId, setDeactivateId] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await userApi.list({ page, limit: 10, search, role: roleFilter });
      setUsers(data.data);
      setPagination(data.pagination);
    } catch {
      toast.error('Failed to load users.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [page, search, roleFilter]);

  const handleCreateInspector = async (payload) => {
    setCreating(true);
    try {
      await userApi.createInspector(payload);
      toast.success('Inspector account created. Login credentials will be emailed to the inspector.');
      setInspectorModal(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create inspector.');
    } finally {
      setCreating(false);
    }
  };

  const handleCreateAdmin = async (payload) => {
    setCreating(true);
    try {
      await userApi.createAdmin(payload);
      toast.success('Admin account created successfully.');
      setAdminModal(false);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create admin.');
    } finally {
      setCreating(false);
    }
  };

  const handleDeactivate = async () => {
    try {
      await userApi.delete(deactivateId);
      toast.success('User deactivated successfully.');
      setDeactivateId(null);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to deactivate user.');
    }
  };

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold">User Management</h1>
          <p className="text-slate-500">Create staff accounts and manage registered users</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setInspectorModal(true)} className="btn-primary">
            <UserPlus className="h-4 w-4" /> Create Inspector
          </button>
          <button onClick={() => setAdminModal(true)} className="btn-secondary">
            <Shield className="h-4 w-4" /> Create Admin
          </button>
        </div>
      </div>

      <div className="mb-4 rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-800">
        <strong>Role policy:</strong> Users self-register with the User role. Only Admins can create Inspector and Admin accounts here.
      </div>

      <div className="card">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              className="input-field pl-10"
              placeholder="Search users..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
          <select className="input-field sm:w-40" value={roleFilter} onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }}>
            <option value="">All Roles</option>
            <option value="admin">Admin</option>
            <option value="inspector">Inspector</option>
            <option value="user">User</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-slate-500">
                <th className="pb-3 font-medium">Name</th>
                <th className="pb-3 font-medium">Email</th>
                <th className="pb-3 font-medium">Role</th>
                <th className="pb-3 font-medium">Status</th>
                <th className="pb-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className="py-8 text-center text-slate-400">Loading...</td></tr>
              ) : users.map((u) => (
                <tr key={u.id} className="border-b border-slate-50">
                  <td className="py-3 font-medium">{u.firstName} {u.lastName}</td>
                  <td className="py-3">{u.email}</td>
                  <td className="py-3">
                    <span className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium capitalize ${roleBadge[u.role]}`}>
                      <Shield className="h-3 w-3" /> {u.role}
                    </span>
                  </td>
                  <td className="py-3">
                    <span className={`rounded-lg px-2 py-1 text-xs ${u.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {u.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="py-3">
                    {u.isActive && (
                      <button
                        onClick={() => setDeactivateId(u.id)}
                        className="rounded-lg border border-red-200 px-3 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                      >
                        Deactivate
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Pagination pagination={pagination} onPageChange={setPage} />
      </div>

      <StaffCreateModal
        open={inspectorModal}
        title="Create Inspector Account"
        roleLabel="Inspector"
        onClose={() => setInspectorModal(false)}
        onSubmit={handleCreateInspector}
        loading={creating}
      />

      <StaffCreateModal
        open={adminModal}
        title="Create Admin Account"
        roleLabel="Admin"
        onClose={() => setAdminModal(false)}
        onSubmit={handleCreateAdmin}
        loading={creating}
      />

      <ConfirmDialog
        open={!!deactivateId}
        title="Deactivate User"
        message="Are you sure you want to deactivate this user? They will no longer be able to sign in."
        onConfirm={handleDeactivate}
        onCancel={() => setDeactivateId(null)}
        confirmText="Yes, Continue"
        danger
      />
    </div>
  );
}
