import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Flame, Mail, Lock, KeyRound, Eye, EyeOff, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import { authApi } from '../services/api';
import { FieldError, fieldClass } from '../components/FieldError';
import { validateResetOtp, validateResetPassword, hasErrors } from '../utils/validation';

export default function ResetPassword() {
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({
    email: location.state?.email || '',
    otp: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [otpVerified, setOtpVerified] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (field === 'otp') setOtpVerified(false);
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleVerifyOtp = async () => {
    const validationErrors = validateResetOtp(form);
    if (hasErrors(validationErrors)) {
      setErrors(validationErrors);
      toast.error('Validation failed. Please check the form.');
      return;
    }

    setLoading(true);
    try {
      await authApi.verifyResetOtp({ email: form.email.trim(), otp: form.otp.trim() });
      setOtpVerified(true);
      toast.success('Code verified. Set your new password below.');
    } catch (err) {
      setOtpVerified(false);
      toast.error(err.response?.data?.message || 'Invalid or expired verification code.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    const emailError = validateResetOtp({ email: form.email, otp: '000000' });
    if (emailError.email) {
      setErrors({ email: emailError.email });
      return;
    }
    setResending(true);
    try {
      const { data } = await authApi.forgotPassword(form.email.trim());
      setOtpVerified(false);
      setForm((prev) => ({ ...prev, otp: '' }));
      toast.success(data.message || 'A new code has been sent.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to resend code.');
    } finally {
      setResending(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validateResetPassword(form);
    if (hasErrors(validationErrors)) {
      setErrors(validationErrors);
      toast.error('Validation failed. Please check the form.');
      return;
    }

    setLoading(true);
    try {
      await authApi.resetPassword({
        email: form.email.trim(),
        otp: form.otp.trim(),
        password: form.password,
      });
      toast.success('Password reset successfully.');
      navigate('/login');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid or expired verification code.');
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

        <h1 className="font-display text-2xl font-bold text-slate-900">Reset password</h1>
        <p className="mt-1 text-sm text-slate-500">
          Enter the 6-digit code from your email, then choose a new password.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-5" noValidate>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Email</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                className={`input-field pl-10 ${fieldClass(errors.email)}`}
                value={form.email}
                onChange={(e) => handleChange('email', e.target.value)}
              />
            </div>
            <FieldError error={errors.email} />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Verification code</label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <KeyRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  className={`input-field pl-10 ${fieldClass(errors.otp)}`}
                  placeholder="123456"
                  value={form.otp}
                  onChange={(e) => handleChange('otp', e.target.value.replace(/\D/g, '').slice(0, 6))}
                />
              </div>
              <button type="button" onClick={handleVerifyOtp} disabled={loading} className="btn-secondary whitespace-nowrap px-4">
                Verify
              </button>
            </div>
            <FieldError error={errors.otp} />
            {otpVerified && <p className="mt-1 text-xs text-green-600">Code verified.</p>}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">New password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type={showPassword ? 'text' : 'password'}
                className={`input-field pl-10 pr-10 ${fieldClass(errors.password)}`}
                value={form.password}
                onChange={(e) => handleChange('password', e.target.value)}
              />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <FieldError error={errors.password} />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">Confirm new password</label>
            <input
              type={showPassword ? 'text' : 'password'}
              className={`input-field ${fieldClass(errors.confirmPassword)}`}
              value={form.confirmPassword}
              onChange={(e) => handleChange('confirmPassword', e.target.value)}
            />
            <FieldError error={errors.confirmPassword} />
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? 'Resetting...' : 'Reset password'}
          </button>
        </form>

        <button
          type="button"
          onClick={handleResend}
          disabled={resending}
          className="mt-4 w-full text-sm font-medium text-slate-600 hover:text-flame-600"
        >
          {resending ? 'Resending...' : 'Resend verification code'}
        </button>

        <Link to="/login" className="mt-6 flex items-center justify-center gap-2 text-sm font-medium text-flame-600 hover:text-flame-700">
          <ArrowLeft className="h-4 w-4" /> Back to sign in
        </Link>
      </div>
    </div>
  );
}
