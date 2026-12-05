export function validateBody(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const issues = result.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      }));
      return res.status(400).json({
        error: issues[0]?.message || 'Invalid request payload',
        details: issues,
      });
    }
    req.validatedBody = result.data;
    next();
  };
}
