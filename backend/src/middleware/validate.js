const { AppError } = require('../utils/AppError');

function validateBody(schema) {
  return (req, _res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      const details = parsed.error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message }));
      return next(new AppError(422, 'Please check the submitted fields.', 'VALIDATION_ERROR', details));
    }
    req.body = parsed.data;
    return next();
  };
}

module.exports = { validateBody };
