// Custom error jisme HTTP status code hota hai
const httpError = (statusCode, message) => {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
};
module.exports = httpError;
