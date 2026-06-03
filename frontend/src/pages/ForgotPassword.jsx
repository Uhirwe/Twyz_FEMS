import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Flame, Mail, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import { authApi } from '../services/api';
import { FieldError, fieldClass } from '../components/FieldError';
import { validateForgotPassword, hasErrors } from '../utils/validation';

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validateForgotPassword({ email });
    if (hasErrors(validationErrors)) {
      setErrors(validationErrors);
      toast.error('Validation failed. Please check the form.');
      return;
    }

    setLoading(true);
    try {
      const { data } = await authApi.forgotPassword(email.trim());
      toast.success(data.message || 'If the email exists, a reset code has been sent.');
      navigate('/reset-password', { state: { email: email.trim() } });
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Failed to send reset code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl">
        <div className="mb-6 flex items-center gap-2">
          <Flame className="h-8 w-8 text-flame-600" />
          <span className="font-display text-2xl font-bold">FEMS</span>
        </div>

        <h1 className="font-display text-2xl font-bold text-slate-900">Forgot password</h1>
        <p className="mt-1 text-sm text-slate-500">
          Enter the exact email on your FEMS account. A 6-digit code will be sent (valid for 10 minutes).
        </p>

        <div className="mt-4 rounded-xl border border-amber-100 bg-amber-50 p-3 text-xs text-amber-900">
          <p className="font-semibold">Not receiving the code?</p>
          <ul className="mt-1 list-inside list-disc space-y-1">
            <li>Use the same email you sign in with (spelling must match exactly).</li>
            <li>Deactivated accounts cannot reset passwords — contact an admin.</li>
            <li>Check your Spam or Promotions folder in Gmail.</li>
          </ul>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 space-y-5" noValidate>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Email</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                className={`input-field pl-10 ${fieldClass(errors.email)}`}
                placeholder="you@company.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) setErrors({});
                }}
              />
            </div>
            <FieldError error={errors.email} />
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? 'Sending code...' : 'Send verification code'}
          </button>
        </form>

        <Link to="/login" className="mt-6 flex items-center justify-center gap-2 text-sm font-medium text-flame-600 hover:text-flame-700">
          <ArrowLeft className="h-4 w-4" /> Back to sign in
        </Link>
      </div>
    </div>
  );
}
