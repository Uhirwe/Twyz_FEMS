import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Flame,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Shield,
  ClipboardCheck,
  Bell,
  BarChart3,
  CheckCircle2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { FieldError, fieldClass } from '../components/FieldError';
import { validateRegister, hasErrors, getApiValidationErrors } from '../utils/validation';

const highlights = [
  {
    icon: Shield,
    title: 'Stay compliant',
    text: 'Track extinguisher expiry dates and inspection status in real time.',
  },
  {
    icon: ClipboardCheck,
    title: 'Request inspections',
    text: 'Schedule checks and report issues directly from your dashboard.',
  },
  {
    icon: Bell,
    title: 'Smart alerts',
    text: 'Receive notifications when action is required on your assets.',
  },
  {
    icon: BarChart3,
    title: 'Clear reporting',
    text: 'View inventory and safety reports built for workplace compliance.',
  },
];

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    agreeToTerms: false,
  });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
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
    const validationErrors = validateRegister(form);
    if (hasErrors(validationErrors)) {
      setErrors(validationErrors);
      toast.error('Validation failed. Please check the form.');
      return;
    }

    setLoading(true);
    try {
      await register({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        password: form.password,
      });
      toast.success('Account created successfully. You can sign in as a User.');
      navigate('/login');
    } catch (err) {
      const apiErrors = getApiValidationErrors(err);
      if (apiErrors) {
        setErrors(apiErrors);
        toast.error('Validation failed.');
      } else {
        toast.error(err.message || err.response?.data?.message || 'Registration failed.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen">
      {/* Hero / illustration panel */}
      <div className="relative hidden w-1/2 overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-flame-950 lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="pointer-events-none absolute -right-20 top-20 h-72 w-72 rounded-full bg-flame-600/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 left-10 h-64 w-64 rounded-full bg-orange-500/10 blur-3xl" />

        <div className="relative flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-flame-600 shadow-lg shadow-flame-600/30">
            <Flame className="h-6 w-6 text-white" />
          </div>
          <div>
            <span className="font-display text-2xl font-bold text-white">FEMS</span>
            <p className="text-xs text-slate-400">Fire Extinguisher Management System</p>
          </div>
        </div>

        <div className="relative space-y-8">
          <div>
            <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-flame-500/30 bg-flame-500/10 px-3 py-1 text-xs font-medium text-flame-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              RESTful Microservices · JWT Secure · Role-Based Access
            </p>
            <h2 className="font-display text-4xl font-bold leading-tight text-white">
              Join the platform that keeps<br />your workplace fire-safe
            </h2>
            <p className="mt-4 max-w-md text-slate-400">
              Register as a standard user to monitor extinguisher status, request inspections,
              report issues, and manage your profile — all in one modern, responsive dashboard.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {highlights.map(({ icon: Icon, title, text }) => (
              <div
                key={title}
                className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm transition hover:border-flame-500/30 hover:bg-white/10"
              >
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-flame-600/20 text-flame-400">
                  <Icon className="h-5 w-5" />
                </div>
                <p className="font-semibold text-white">{title}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">{text}</p>
              </div>
            ))}
          </div>

          {/* Decorative illustration block */}
          <div className="rounded-2xl border border-dashed border-white/15 bg-gradient-to-r from-flame-950/50 to-slate-900/50 p-5">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-flame-500 to-flame-700 shadow-xl">
                <Flame className="h-8 w-8 text-white" />
              </div>
              <div>
                <p className="text-sm font-medium text-white">Built for scalability &amp; maintainability</p>
                <p className="mt-1 text-xs text-slate-400">
                  Microservices architecture · PostgreSQL · React · Node.js · OpenAPI documented APIs
                </p>
              </div>
            </div>
          </div>
        </div>

        <p className="relative text-sm text-slate-500">
          © 2026 Fire Extinguisher Management System
        </p>
      </div>

      {/* Registration form */}
      <div className="flex flex-1 items-center justify-center p-6">
        <div className="w-full max-w-lg">
          <div className="mb-8 lg:hidden">
            <div className="flex items-center gap-2">
              <Flame className="h-8 w-8 text-flame-600" />
              <span className="font-display text-2xl font-bold">FEMS</span>
            </div>
            <p className="mt-2 text-sm text-slate-500">
              Fire Extinguisher Management System — create your user account
            </p>
          </div>

          <h1 className="font-display text-2xl font-bold text-slate-900">Create your account</h1>
          <p className="mt-1 text-slate-500">
            Self-registration is for <span className="font-medium text-slate-700">User</span> accounts only.
            Inspectors and Admins are created by a system administrator.
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">First name</label>
                <input
                  className={`input-field ${fieldClass(errors.firstName)}`}
                  placeholder="John"
                  value={form.firstName}
                  onChange={(e) => handleChange('firstName', e.target.value)}
                />
                <FieldError error={errors.firstName} />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Last name</label>
                <input
                  className={`input-field ${fieldClass(errors.lastName)}`}
                  placeholder="Doe"
                  value={form.lastName}
                  onChange={(e) => handleChange('lastName', e.target.value)}
                />
                <FieldError error={errors.lastName} />
              </div>
            </div>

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

            <div className="grid gap-4 sm:grid-cols-2">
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
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Confirm password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    className={`input-field pl-10 pr-10 ${fieldClass(errors.confirmPassword)}`}
                    placeholder="••••••••"
                    value={form.confirmPassword}
                    onChange={(e) => handleChange('confirmPassword', e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                  >
                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <FieldError error={errors.confirmPassword} />
              </div>
            </div>

            <div>
              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  checked={form.agreeToTerms}
                  onChange={(e) => handleChange('agreeToTerms', e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-flame-600 focus:ring-flame-500"
                />
                <span className="text-sm text-slate-600">
                  I agree to the Terms of Service and Privacy Policy for safety data handling.
                </span>
              </label>
              <FieldError error={errors.agreeToTerms} />
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? 'Creating account...' : 'Create account'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-flame-600 hover:text-flame-700">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
