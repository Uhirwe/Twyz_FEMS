import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Flame, Mail, Lock, Eye, EyeOff } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { FieldError, fieldClass } from '../components/FieldError';
import { validateLogin, hasErrors } from '../utils/validation';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validateLogin(form);
    if (hasErrors(validationErrors)) {
      setErrors(validationErrors);
      toast.error('Validation failed. Please check the form.');
      return;
    }

    setLoading(true);
    try {
      await login(form.email.trim(), form.password);
      toast.success('Login successful.');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.message || err.response?.data?.message || 'Invalid credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen">
      <div className="hidden w-1/2 bg-gradient-to-br from-slate-950 via-slate-900 to-flame-950 lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-flame-600">
            <Flame className="h-6 w-6 text-white" />
          </div>
          <span className="font-display text-2xl font-bold text-white">FEMS</span>
        </div>
        <div>
          <h2 className="font-display text-4xl font-bold leading-tight text-white">
            Protect lives with<br />smart fire safety
          </h2>
          <p className="mt-4 max-w-md text-slate-400">
            Manage fire extinguishers, schedule inspections, track maintenance, and generate compliance reports — all in one platform.
          </p>
        </div>
        <p className="text-sm text-slate-500">© 2026 Fire Extinguisher Management System</p>
      </div>

      <div className="flex flex-1 items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <div className="flex items-center gap-2">
              <Flame className="h-8 w-8 text-flame-600" />
              <span className="font-display text-2xl font-bold">FEMS</span>
            </div>
          </div>

          <h1 className="font-display text-2xl font-bold text-slate-900">Welcome back</h1>
          <p className="mt-1 text-slate-500">Sign in to your account to continue</p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5" noValidate>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  className={`input-field pl-10 ${fieldClass(errors.email)}`}
                  placeholder="you@company.com"
                  value={form.email}
                  onChange={(e) => handleChange('email', e.target.value)}
                />
              </div>
              <FieldError error={errors.email} />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  className={`input-field pl-10 pr-10 ${fieldClass(errors.password)}`}
                  placeholder="••••••••"
                  value={form.password}
                  onChange={(e) => handleChange('password', e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <FieldError error={errors.password} />
            </div>

            <div className="text-right">
              <Link to="/forgot-password" className="text-sm font-medium text-flame-600 hover:text-flame-700">
                Forgot password?
              </Link>
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">
            Don't have an account?{' '}
            <Link to="/register" className="font-semibold text-flame-600 hover:text-flame-700">
              Create account
            </Link>
          </p>

          <div className="mt-8 rounded-xl bg-slate-100 p-4 text-xs text-slate-600">
            <p className="font-semibold">Seeded Admin account:</p>
            <p>Email: admin@fems.com</p>
            <p>Password: Password123!</p>
            <p className="mt-2 text-slate-500">Standard users register via Create Account. Inspectors and Admins are created by an Admin.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
