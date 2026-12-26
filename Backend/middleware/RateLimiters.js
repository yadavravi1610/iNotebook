const { rateLimit } = require("express-rate-limit");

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

const emailKey = (req) => String(req.body?.email).trim().toLowerCase();
const userKey = (req) => String(req.token._id);

// OTP emails requested from one IP address
const sendOtpIpLimiter = createLimiter({ limit: 10 });

// OTP emails sent to one inbox, whichever IP address asks for them
const sendOtpEmailLimiter = createLimiter({
  limit: 3,
  keyGenerator: emailKey,
});

// Failed signups and logins from one IP address
const signupLimiter = createLimiter({ limit: 20, skipSuccessfulRequests: true });
const loginLimiter = createLimiter({ limit: 10, skipSuccessfulRequests: true });

// Failed logins to one account, whichever IP addresses they come from
const loginEmailLimiter = createLimiter({
  limit: 20,
  skipSuccessfulRequests: true,
  keyGenerator: emailKey,
});

// Notes API, per logged in user: these go after VerifyToken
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
