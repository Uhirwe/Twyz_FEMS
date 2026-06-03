const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1h';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'your-super-secret-refresh-key-change-in-production';
const JWT_REFRESH_EXPIRES_IN = process.env.JWT_REFRESH_EXPIRES_IN || '7d';
const OTP_EXPIRES_MINUTES = parseInt(process.env.OTP_EXPIRES_MINUTES || '10', 10);

const hashPassword = async (password) => bcrypt.hash(password, 12);

const comparePassword = async (password, hash) => bcrypt.compare(password, hash);

/** 6-digit cryptographically secure OTP for password recovery only. */
const generateOtp = () => String(crypto.randomInt(100000, 1000000));

const hashOtp = async (otp) => bcrypt.hash(otp, 10);

const verifyOtp = async (otp, hash) => bcrypt.compare(otp, hash);

const getOtpExpiryDate = () => new Date(Date.now() + OTP_EXPIRES_MINUTES * 60 * 1000);

const generateAccessToken = (user) =>
  jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );

const generateRefreshToken = (user) =>
  jwt.sign({ id: user.id, type: 'refresh' }, JWT_REFRESH_SECRET, {
    expiresIn: JWT_REFRESH_EXPIRES_IN,
  });

const verifyAccessToken = (token) => jwt.verify(token, JWT_SECRET);

const verifyRefreshToken = (token) => jwt.verify(token, JWT_REFRESH_SECRET);

module.exports = {
  hashPassword,
  comparePassword,
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  generateOtp,
  hashOtp,
  verifyOtp,
  getOtpExpiryDate,
  OTP_EXPIRES_MINUTES,
  JWT_EXPIRES_IN,
  JWT_REFRESH_EXPIRES_IN,
};
