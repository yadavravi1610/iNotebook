const express = require("express");
const {body} = require("express-validator");
const {create_new_user, user_login, sendOTPtouser} = require("../controller/usercontroller");
const {sendOtpIpLimiter, sendOtpEmailLimiter, signupLimiter, loginLimiter, loginEmailLimiter} = require("../middleware/RateLimiters");

const router = express().router

// bcrypt ignores everything after 72 bytes
const MAX_PASSWORD_BYTES = 72;

router.post("/create-new-user", signupLimiter, [
    body("name").isString().withMessage("Invalid Name").isLength({min:3}).withMessage("Name must be at least 3 characters long"),
    body("email").isEmail().withMessage("Invalid Email"),
    body("mobile").isMobilePhone("en-IN").withMessage("Invalid Mobile Number"),
    body("otp").isString().withMessage("Invalid OTP").isLength({min:6, max:6}).withMessage("Invalid OTP"),
    body("password").isString().withMessage("Invalid Password").isLength({min:6}).withMessage("Password must be at least 6 characters long").isByteLength({max:MAX_PASSWORD_BYTES}).withMessage("Password must be at most 72 characters long"),
    body("confirmPassword").isString().withMessage("Invalid Confirm Password").isLength({min:6}).withMessage("Confirm Password must be at least 6 characters long"),

], create_new_user)

router.post("/login-user", loginLimiter, loginEmailLimiter, [
   body("email").isEmail().withMessage("Invalid Email"), 
   body("password").isString().withMessage("Invalid Password").isLength({min:6}).withMessage("Password must be at least 6 characters long")
],user_login)

router.post("/send-otp-user", sendOtpIpLimiter, sendOtpEmailLimiter, [
     body("email").isEmail().withMessage("Invalid Email")
], sendOTPtouser)

module.exports = router