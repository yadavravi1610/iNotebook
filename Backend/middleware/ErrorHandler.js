// Express recognises an error handler by its four arguments, so next has to stay
const ErrorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);

  const status = err.status || 500;

  if (status >= 500) {
    console.error(err);
    return res.status(status).json({ message: "Internal Server Error", success: false });
  }

  const message =
    status === 413 ? "The data you sent is too large" : "Invalid request";
  return res.status(status).json({ message, success: false });
};

module.exports = ErrorHandler;
