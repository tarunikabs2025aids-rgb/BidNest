const { ApiError } = require('../utils/apiResponse');

function validate(schema, source = 'body') {
  return (req, res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const formatted = result.error.errors.map((e) => ({
        field: e.path.join('.'),
        message: e.message,
      }));
      return next(new ApiError(400, formatted[0]?.message || 'Validation failed', formatted));
    }
    req[source] = result.data;
    next();
  };
}

module.exports = validate;
