const notFound = (req, res, next) => {
  res.status(404);
  next(new Error(`Route not found: ${req.originalUrl}`));
};

const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || (res.statusCode === 200 ? 500 : res.statusCode);
  let message = err.message;

  // Mongoose: galat id
  if (err.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid id';
  }
  // Mongoose: duplicate key
  if (err.code === 11000) {
    statusCode = 400;
    message = 'Duplicate value, record already exists';
  }
  // Mongoose: validation
  if (err.name === 'ValidationError') {
    statusCode = 400;
  }

  if (statusCode >= 500) console.error(err);
  res.status(statusCode).json({ success: false, message });
};

module.exports = { notFound, errorHandler };
