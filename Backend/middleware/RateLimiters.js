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

// OTP emails requested from one IP address
const sendOtpIpLimiter = createLimiter({ limit: 10 });

// OTP emails sent to one inbox, whichever IP address asks for them
const sendOtpEmailLimiter = createLimiter({
  limit: 3,
  keyGenerator: (req) => String(req.body?.email).trim().toLowerCase(),
});

// Failed signups and logins from one IP address
const signupLimiter = createLimiter({ limit: 20, skipSuccessfulRequests: true });
const loginLimiter = createLimiter({ limit: 10, skipSuccessfulRequests: true });

module.exports = {
  sendOtpIpLimiter,
  sendOtpEmailLimiter,
  signupLimiter,
  loginLimiter,
};
