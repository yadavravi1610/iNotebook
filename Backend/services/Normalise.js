// One way of writing each email and mobile number, so that the same person cannot get two accounts

const normaliseEmail = (email) => String(email).trim().toLowerCase();

// "+91 98765-43210", "919876543210" and "09876543210" all become "9876543210".
// Anything that is not an Indian mobile number is returned without the spaces and dashes
const normaliseMobile = (mobile) => {
  const compact = String(mobile).replace(/[\s-]/g, "");
  return compact.replace(/^(?:\+?91|0)(?=[6-9]\d{9}$)/, "");
};

module.exports = { normaliseEmail, normaliseMobile };
