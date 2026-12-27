
const { validationResult } = require("express-validator");
const UserModel = require("../models/UserModel");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const sendOTPtoEmail = require("../services/LoginOTP");
const OTPModel = require("../models/OTPModel");
const { normaliseEmail } = require("../services/Normalise");

const MAX_OTP_ATTEMPTS = 5;

// Compared when the email is not registered, so both cases take the same time
const UNUSED_HASH = bcrypt.hashSync("no-such-user", 10);

// Accounts made before emails were saved in one format may have capital letters: try the email as
// typed first, so that their owners can still log in
const findUserByEmail = async (email) =>
  (await UserModel.findOne({ email })) ||
  UserModel.findOne({ email: normaliseEmail(email) });

const create_new_user = async (req, res) => {
  try {
    const errors = validationResult(req);
    // console.log(req.body);

    if (errors.array().length > 0) {
      return res.status(400).json({
        message: "Validation Error",
        success: false,
        errors: errors.array(),
      });
    }

    const exist_otp = await OTPModel.findOne({ email: req.body.email })
      .sort({ _id: -1 })
      .limit(1);

    // console.log(exist_otp);

    if (!exist_otp) {
      return res.status(400).json({ message: "Invalid OTP", success: false });
    }
    // const exist_otp = await OTPModel.findOne({otpCode: req.body.otp});
    // console.log(exist_otp);

    // Count the attempt before comparing, so parallel guesses cannot get past the limit
    const attempt = await OTPModel.findOneAndUpdate(
      { _id: exist_otp._id, attempts: { $not: { $gte: MAX_OTP_ATTEMPTS } } },
      { $inc: { attempts: 1 } },
    );

    if (!attempt) {
      return res.status(429).json({
        message: "Too many wrong attempts. Please request a new OTP.",
        success: false,
      });
    }

    if (exist_otp.otpCode !== req.body.otp) {
      return res.status(400).json({ message: "Invalid OTP", success: false });
    }

    // The OTP was right, so this attempt does not count as a wrong one
    await OTPModel.updateOne({ _id: exist_otp._id }, { $inc: { attempts: -1 } });

    const exist_email = await UserModel.findOne({ email: req.body.email });
    if (exist_email) {
      return res.status(400).json({ message: "Email already exists", success:false });
    }

    const exist_mobile = await UserModel.findOne({ mobile: req.body.mobile });
    if (exist_mobile) {
      return res.status(400).json({ message: "Mobile already exists", success:false });
    }

    if (req.body.password !== req.body.confirmPassword) {
      return res
        .status(400)
        .json({ message: "Password and Confirm Password do not match", success: false });
    }

    // if(req.body.otp == exist_email.otpCode)

    const hash = await bcrypt.hash(req.body.password, 10);

    const newUser = await UserModel.create({
      name: req.body.name,
      email: req.body.email,
      mobile: req.body.mobile,
      password: hash,
    });

    return res
      .status(200)
      .json({ message: "Account created successfully", success: true });
  } catch (error) {
    // console.log(error);
    return res
      .status(500)
      .json({ message: "Internal Server Error", success: false });
  }
};

const user_login = async (req, res) => {
  try {
    const errors = validationResult(req);

    if (errors.array().length > 0) {
      return res.status(400).json({
        message: "Validation Error",
        success: false,
        errors: errors.array(),
      });
    }

    const exist_email = await findUserByEmail(req.body.email);
    // console.log(exist_email);

    const flag = await bcrypt.compare(
      req.body.password,
      exist_email ? exist_email.password : UNUSED_HASH,
    );
    if (!exist_email || !flag) {
      return res
        .status(400)
        .json({ message: "Invalid email or password", success: false });
    }

    const token = jwt.sign(
      {
        _id: exist_email._id,
        email: exist_email.email,
        mobile: exist_email.mobile,
      },
      process.env.SECRET_KEY,
      { expiresIn: "1d" },
    );

    return res
      .status(200)
      .json({ message: "Login successfully", token: token, success: true });
  } catch (error) {
    // console.log(error);
    return res
      .status(500)
      .json({ message: "Internal Server Error", success: false });
  }
};

const sendOTPtouser = async (req, res) => {
  try {
    const errors = validationResult(req);
    // console.log(req.body);

    if (errors.array().length > 0) {
      return res.status(400).json({
        message: "Validation Error",
        success: false,
        errors: errors.array(),
      });
    }

    const exist_email = await UserModel.findOne({ email: req.body.email });
    if (!exist_email) {
      try {
        await sendOTPtoEmail(req.body.email);
      } catch (error) {
        console.error("Error while sending OTP:", error);
        return res.status(502).json({
          message: "Could not send the OTP. Please try again.",
          success: false,
        });
      }

      return res
        .status(200)
        .json({ message: "OTP sent successfully", success: true });
    }

    return res
      .status(400)
      .json({ message: "Email already exists", success: false });
  } catch (error) {
    // console.log(error);
    return res
      .status(500)
      .json({ message: "Internal Server Error", success: false });
  }
};

module.exports = { create_new_user, user_login, sendOTPtouser };
