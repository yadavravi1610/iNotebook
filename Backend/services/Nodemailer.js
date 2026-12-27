const nodemailer = require("nodemailer");

// Create a transporter using SMTP
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: 587,
  secure: false, // use STARTTLS (upgrade connection to TLS after connecting)
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
  // The user is waiting for the answer: do not hang for minutes
  connectionTimeout: 10000,
  greetingTimeout: 10000,
  socketTimeout: 15000,
}); 

module.exports = transporter