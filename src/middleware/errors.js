const { ZodError } = require('zod');

function notFound(req, res) {
  res.status(404).json({ message: 'Not found.', error: 'Not found.' });
}

// Every error leaves as JSON. The message goes out under both `message` and
// `error`, because older routes used one or the other and clients read either.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let status = err.status || err.statusCode || 500;
  let message;

  if (err instanceof ZodError) {
    status = 400;
    message = err.issues[0]?.message || 'Invalid request.';
  } else if (err.name === 'ValidationError' || err.name === 'CastError') {
    status = 400;
    message = 'Invalid request.';
  } else if (err.code === 11000) {
    status = 409;
    message = 'An account already exists with that email.';
  } else if (status >= 500) {
    console.error(err);
    message = 'Something went wrong.';
  } else {
    message = err.expose ? err.message : 'Bad request.';
  }

  res.status(status).json({ message, error: message });
}

module.exports = { errorHandler, notFound };
