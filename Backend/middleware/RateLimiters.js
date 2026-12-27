const { rateLimit } = require("express-rate-limit");
const MongoRateLimitStore = require("../services/MongoRateLimitStore");
const { normaliseEmail } = require("../services/Normalise");

const WINDOW_MS = 15 * 60 * 1000; // 15 minutes

const createLimiter = (options) =>
  rateLimit({
    windowMs: WINDOW_MS,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      message: "Too many attempts. Please try again after 15 minutes.",
      success: false,
    },
    ...options,
  });

// Counted in MongoDB, so the limit is the same however many servers are running
const createSharedLimiter = (name, options) =>
  createLimiter({ store: new MongoRateLimitStore(name), ...options });

const emailKey = (req) => normaliseEmail(req.body?.email);
const userKey = (req) => String(req.token._id);

// OTP emails requested from one IP address
const sendOtpIpLimiter = createSharedLimiter("otp-ip", { limit: 10 });

// OTP emails sent to one inbox, whichever IP address asks for them
const sendOtpEmailLimiter = createSharedLimiter("otp-email", {
  limit: 3,
  skipFailedRequests: true, // count only the emails that were sent
  keyGenerator: emailKey,
});

// Failed signups and logins from one IP address
const signupLimiter = createSharedLimiter("signup-ip", {
  limit: 20,
  skipSuccessfulRequests: true,
});
const loginLimiter = createSharedLimiter("login-ip", {
  limit: 10,
  skipSuccessfulRequests: true,
});

// Failed logins to one account, whichever IP addresses they come from
const loginEmailLimiter = createSharedLimiter("login-email", {
  limit: 20,
  skipSuccessfulRequests: true,
  keyGenerator: emailKey,
});

// Notes API, per logged in user: these go after VerifyToken.
// Counted in memory on each server: they only stop flooding, and this saves a
// database write on every request
const notesMessage = {
  message: "Too many requests. Please try again after some time.",
  success: false,
};
const notesReadLimiter = createLimiter({
  limit: 300,
  keyGenerator: userKey,
  message: notesMessage,
});
const notesWriteLimiter = createLimiter({
  limit: 100,
  keyGenerator: userKey,
  message: notesMessage,
});

module.exports = {
  sendOtpIpLimiter,
  sendOtpEmailLimiter,
  signupLimiter,
  loginLimiter,
  loginEmailLimiter,
  notesReadLimiter,
  notesWriteLimiter,
};
