// Parses req.body with a zod schema and replaces it with the clean result.
// A failed parse throws a ZodError, which the error handler turns into a 400.
function validate(schema) {
  return (req, res, next) => {
    req.body = schema.parse(req.body ?? {});
    next();
  };
}

module.exports = validate;
