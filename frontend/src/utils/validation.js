const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const validateEmail = (email) => {
  if (!email?.trim()) return 'Email is required.';
  if (!EMAIL_REGEX.test(email.trim())) return 'Please enter a valid email address.';
  return null;
};

export const validatePassword = (password) => {
  if (!password) return 'Password is required.';
  if (password.length < 8) return 'Password must be at least 8 characters.';
  if (!/[A-Z]/.test(password)) return 'Password must contain an uppercase letter.';
  if (!/[a-z]/.test(password)) return 'Password must contain a lowercase letter.';
  if (!/[0-9]/.test(password)) return 'Password must contain a number.';
  return null;
};

export const validateRequired = (value, fieldName) => {
  if (!value?.trim?.() && value !== 0) return `${fieldName} is required.`;
  return null;
};

export const validateLogin = ({ email, password }) => {
  const errors = {};
  const emailError = validateEmail(email);
  if (emailError) errors.email = emailError;
  if (!password) errors.password = 'Password is required.';
  return errors;
};

export const validateRegister = ({ firstName, lastName, email, password, confirmPassword, agreeToTerms }) => {
  const errors = {};
  const firstNameError = validateRequired(firstName, 'First name');
  if (firstNameError) errors.firstName = firstNameError;
  const lastNameError = validateRequired(lastName, 'Last name');
  if (lastNameError) errors.lastName = lastNameError;
  const emailError = validateEmail(email);
  if (emailError) errors.email = emailError;
  const passwordError = validatePassword(password);
  if (passwordError) errors.password = passwordError;
  if (!confirmPassword) errors.confirmPassword = 'Please confirm your password.';
  else if (password !== confirmPassword) errors.confirmPassword = 'Passwords do not match.';
  if (!agreeToTerms) errors.agreeToTerms = 'You must agree to the Terms of Service and Privacy Policy.';
  return errors;
};

export const validateStaffCreate = ({ firstName, lastName, email, password, confirmPassword }) => {
  const errors = {};
  if (validateRequired(firstName, 'First name')) errors.firstName = validateRequired(firstName, 'First name');
  if (validateRequired(lastName, 'Last name')) errors.lastName = validateRequired(lastName, 'Last name');
  const emailError = validateEmail(email);
  if (emailError) errors.email = emailError;
  const passwordError = validatePassword(password);
  if (passwordError) errors.password = passwordError;
  if (!confirmPassword) errors.confirmPassword = 'Please confirm the password.';
  else if (password !== confirmPassword) errors.confirmPassword = 'Passwords do not match.';
  return errors;
};

export const validateExtinguisher = ({ serialNumber, location, installationDate, expiryDate }) => {
  const errors = {};
  if (validateRequired(serialNumber, 'Serial number')) errors.serialNumber = validateRequired(serialNumber, 'Serial number');
  if (validateRequired(location, 'Location')) errors.location = validateRequired(location, 'Location');
  if (!installationDate) errors.installationDate = 'Installation date is required.';
  if (!expiryDate) errors.expiryDate = 'Expiry date is required.';
  if (installationDate && expiryDate && new Date(expiryDate) <= new Date(installationDate)) {
    errors.expiryDate = 'Expiry date must be after installation date.';
  }
  return errors;
};

export const validateForgotPassword = ({ email }) => {
  const errors = {};
  const emailError = validateEmail(email);
  if (emailError) errors.email = emailError;
  return errors;
};

export const validateResetOtp = ({ email, otp }) => {
  const errors = {};
  const emailError = validateEmail(email);
  if (emailError) errors.email = emailError;
  if (!otp?.trim()) errors.otp = 'Verification code is required.';
  else if (!/^\d{6}$/.test(otp.trim())) errors.otp = 'Enter the 6-digit code from your email.';
  return errors;
};

export const validateResetPassword = ({ email, otp, password, confirmPassword }) => {
  const errors = { ...validateResetOtp({ email, otp }) };
  const passwordError = validatePassword(password);
  if (passwordError) errors.password = passwordError;
  if (!confirmPassword) errors.confirmPassword = 'Please confirm your new password.';
  else if (password !== confirmPassword) errors.confirmPassword = 'Passwords do not match.';
  return errors;
};

export const validateInspection = ({ extinguisherId, inspectorId, scheduledDate, scheduledTime, notes }, role = 'admin') => {
  const errors = {};
  if (!extinguisherId) errors.extinguisherId = 'Please select an extinguisher.';
  if (role === 'admin') {
    if (!inspectorId) errors.inspectorId = 'Please select an inspector.';
    if (!scheduledDate) errors.scheduledDate = 'Scheduled date is required.';
    else {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (new Date(scheduledDate) < today) errors.scheduledDate = 'Scheduled date cannot be in the past.';
    }
    if (!scheduledTime) errors.scheduledTime = 'Scheduled time is required.';
  }
  if (role === 'user') {
    if (!notes?.trim() || notes.trim().length < 5) {
      errors.notes = 'Please describe the inspection request (at least 5 characters).';
    }
  }
  return errors;
};

export const validateIssueReport = ({ description }) => {
  const errors = {};
  if (!description?.trim() || description.trim().length < 10) {
    errors.description = 'Please describe the issue (at least 10 characters).';
  }
  return errors;
};

export const validateMaintenance = ({ extinguisherId, actionTaken, dateOfAction }) => {
  const errors = {};
  if (!extinguisherId) errors.extinguisherId = 'Please select an extinguisher.';
  if (validateRequired(actionTaken, 'Action taken')) errors.actionTaken = validateRequired(actionTaken, 'Action taken');
  if (!dateOfAction) errors.dateOfAction = 'Date of action is required.';
  return errors;
};

export const validateProfile = ({ firstName, lastName, email }) => {
  const errors = {};
  if (validateRequired(firstName, 'First name')) errors.firstName = validateRequired(firstName, 'First name');
  if (validateRequired(lastName, 'Last name')) errors.lastName = validateRequired(lastName, 'Last name');
  const emailError = validateEmail(email);
  if (emailError) errors.email = emailError;
  return errors;
};

export const validateChangePassword = ({ currentPassword, newPassword, confirmPassword }) => {
  const errors = {};
  if (!currentPassword) errors.currentPassword = 'Current password is required.';
  const passwordError = validatePassword(newPassword);
  if (passwordError) errors.newPassword = passwordError;
  if (!confirmPassword) errors.confirmPassword = 'Please confirm your new password.';
  else if (newPassword !== confirmPassword) errors.confirmPassword = 'Passwords do not match.';
  if (currentPassword && newPassword && currentPassword === newPassword) {
    errors.newPassword = 'New password must be different from current password.';
  }
  return errors;
};

export const hasErrors = (errors) => Object.keys(errors).length > 0;

export const getApiValidationErrors = (err) => {
  const apiErrors = err?.response?.data?.errors;
  if (!Array.isArray(apiErrors)) return null;
  return apiErrors.reduce((acc, { field, message }) => {
    acc[field] = message;
    return acc;
  }, {});
};
