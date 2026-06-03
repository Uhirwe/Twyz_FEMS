import { useEffect, useState } from 'react';
import { User, Lock, Bell, Mail } from 'lucide-react';
import toast from 'react-hot-toast';
import { userApi, notificationApi, authApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import ConfirmDialog from '../components/ConfirmDialog';
import { FieldError, fieldClass } from '../components/FieldError';
import {
  validateProfile,
  validateChangePassword,
  validateEmail,
  hasErrors,
} from '../utils/validation';

export default function Profile() {
  const { user, loadUser } = useAuth();
  const [profile, setProfile] = useState({ firstName: '', lastName: '', email: '' });
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [notifications, setNotifications] = useState([]);
  const [resetEmail, setResetEmail] = useState('');
  const [confirmPasswordOpen, setConfirmPasswordOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('profile');
  const [profileErrors, setProfileErrors] = useState({});
  const [passwordErrors, setPasswordErrors] = useState({});
  const [resetEmailError, setResetEmailError] = useState('');

  useEffect(() => {
    if (user) {
      setProfile({ firstName: user.firstName, lastName: user.lastName, email: user.email });
    }
  }, [user]);

  useEffect(() => {
    notificationApi.list({ limit: 10 }).then(({ data }) => setNotifications(data.data)).catch(() => {});
  }, []);

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    const validationErrors = validateProfile(profile);
    if (hasErrors(validationErrors)) {
      setProfileErrors(validationErrors);
      toast.error('Validation failed. Please check the form.');
      return;
    }
    try {
      await userApi.updateProfile(profile);
      toast.success('Profile updated successfully.');
      setProfileErrors({});
      loadUser();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile.');
    }
  };

  const handlePasswordChange = async () => {
    const validationErrors = validateChangePassword(passwordForm);
    if (hasErrors(validationErrors)) {
      setPasswordErrors(validationErrors);
      toast.error('Validation failed. Please check the form.');
      setConfirmPasswordOpen(false);
      return;
    }
    try {
      await userApi.changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      toast.success('Password changed successfully.');
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPasswordErrors({});
      setConfirmPasswordOpen(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change password.');
      setConfirmPasswordOpen(false);
    }
  };

  const handleForgotPassword = async (e) => {
    e.preventDefault();
    const emailError = validateEmail(resetEmail);
    if (emailError) {
      setResetEmailError(emailError);
      toast.error('Validation failed.');
      return;
    }
    try {
      await authApi.forgotPassword(resetEmail.trim());
      toast.success('If the email exists, a reset link has been sent.');
      setResetEmailError('');
    } catch {
      toast.error('Failed to send reset email.');
    }
  };

  const tabs = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'password', label: 'Password', icon: Lock },
    { id: 'notifications', label: 'Notifications', icon: Bell },
  ];

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold">Profile Management</h1>
        <p className="text-slate-500">Manage your account settings</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-4">
        <div className="space-y-2">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                activeTab === id ? 'bg-flame-600 text-white' : 'bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="h-4 w-4" /> {label}
            </button>
          ))}
        </div>

        <div className="lg:col-span-3">
          {activeTab === 'profile' && (
            <div className="card">
              <h2 className="mb-4 font-display font-bold">Personal Information</h2>
              <form onSubmit={handleProfileUpdate} className="max-w-md space-y-4" noValidate>
                <div>
                  <label className="mb-1 block text-sm font-medium">First Name</label>
                  <input
                    className={`input-field ${fieldClass(profileErrors.firstName)}`}
                    value={profile.firstName}
                    onChange={(e) => {
                      setProfile({ ...profile, firstName: e.target.value });
                      if (profileErrors.firstName) setProfileErrors((p) => ({ ...p, firstName: undefined }));
                    }}
                  />
                  <FieldError error={profileErrors.firstName} />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">Last Name</label>
                  <input
                    className={`input-field ${fieldClass(profileErrors.lastName)}`}
                    value={profile.lastName}
                    onChange={(e) => {
                      setProfile({ ...profile, lastName: e.target.value });
                      if (profileErrors.lastName) setProfileErrors((p) => ({ ...p, lastName: undefined }));
                    }}
                  />
                  <FieldError error={profileErrors.lastName} />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">Email</label>
                  <input
                    type="email"
                    className={`input-field ${fieldClass(profileErrors.email)}`}
                    value={profile.email}
                    onChange={(e) => {
                      setProfile({ ...profile, email: e.target.value });
                      if (profileErrors.email) setProfileErrors((p) => ({ ...p, email: undefined }));
                    }}
                  />
                  <FieldError error={profileErrors.email} />
                </div>
                <button type="submit" className="btn-primary">Save Changes</button>
              </form>
            </div>
          )}

          {activeTab === 'password' && (
            <div className="space-y-6">
              <div className="card">
                <h2 className="mb-4 font-display font-bold">Change Password</h2>
                <div className="space-y-4 max-w-md">
                  <div>
                    <label className="mb-1 block text-sm font-medium">Current Password</label>
                    <input
                      type="password"
                      className={`input-field ${fieldClass(passwordErrors.currentPassword)}`}
                      value={passwordForm.currentPassword}
                      onChange={(e) => {
                        setPasswordForm({ ...passwordForm, currentPassword: e.target.value });
                        if (passwordErrors.currentPassword) setPasswordErrors((p) => ({ ...p, currentPassword: undefined }));
                      }}
                    />
                    <FieldError error={passwordErrors.currentPassword} />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium">New Password</label>
                    <input
                      type="password"
                      className={`input-field ${fieldClass(passwordErrors.newPassword)}`}
                      value={passwordForm.newPassword}
                      onChange={(e) => {
                        setPasswordForm({ ...passwordForm, newPassword: e.target.value });
                        if (passwordErrors.newPassword) setPasswordErrors((p) => ({ ...p, newPassword: undefined }));
                      }}
                    />
                    <FieldError error={passwordErrors.newPassword} />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium">Confirm New Password</label>
                    <input
                      type="password"
                      className={`input-field ${fieldClass(passwordErrors.confirmPassword)}`}
                      value={passwordForm.confirmPassword}
                      onChange={(e) => {
                        setPasswordForm({ ...passwordForm, confirmPassword: e.target.value });
                        if (passwordErrors.confirmPassword) setPasswordErrors((p) => ({ ...p, confirmPassword: undefined }));
                      }}
                    />
                    <FieldError error={passwordErrors.confirmPassword} />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const validationErrors = validateChangePassword(passwordForm);
                      if (hasErrors(validationErrors)) {
                        setPasswordErrors(validationErrors);
                        toast.error('Validation failed. Please check the form.');
                        return;
                      }
                      setConfirmPasswordOpen(true);
                    }}
                    className="btn-primary"
                  >
                    Change Password
                  </button>
                </div>
              </div>

              <div className="card">
                <h2 className="mb-4 font-display font-bold">Recover Password</h2>
                <form onSubmit={handleForgotPassword} className="max-w-md space-y-4" noValidate>
                  <div>
                    <label className="mb-1 block text-sm font-medium">Email Address</label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type="email"
                        className={`input-field pl-10 ${fieldClass(resetEmailError)}`}
                        value={resetEmail}
                        onChange={(e) => {
                          setResetEmail(e.target.value);
                          if (resetEmailError) setResetEmailError('');
                        }}
                      />
                    </div>
                    <FieldError error={resetEmailError} />
                  </div>
                  <button type="submit" className="btn-secondary">Send Reset Link</button>
                </form>
              </div>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="card">
              <h2 className="mb-4 font-display font-bold">Notifications</h2>
              <div className="space-y-3">
                {notifications.length === 0 ? (
                  <p className="text-slate-400">No notifications</p>
                ) : notifications.map((n) => (
                  <div key={n.id} className={`rounded-xl border p-4 ${n.status === 'unread' ? 'border-flame-200 bg-flame-50' : 'border-slate-100'}`}>
                    <p className="text-sm">{n.message}</p>
                    <p className="mt-1 text-xs text-slate-400">{new Date(n.dateCreated).toLocaleString()}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmPasswordOpen}
        title="Change Password"
        message="Are you sure you want to continue? Your password will be updated immediately."
        onConfirm={handlePasswordChange}
        onCancel={() => setConfirmPasswordOpen(false)}
        confirmText="Yes, Continue"
      />
    </div>
  );
}
