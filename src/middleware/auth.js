const User = require('../models/User');
const HttpError = require('../utils/httpError');

// Accepts either "Authorization: Bearer <jwt>" or the alignSession cookie.
function requireAuth(tokens) {
  return async (req, res, next) => {
    const header = req.get('authorization') || '';
    const bearer = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
    const token = bearer || req.cookies?.[tokens.COOKIE_NAME];

    if (!token) {
      throw new HttpError(401, 'Please sign in to continue.');
    }

    let payload;
    try {
      payload = tokens.verify(token);
    } catch {
      throw new HttpError(401, 'Your session is no longer valid.');
    }

    const user = await User.findById(payload.sub);
    if (!user) {
      throw new HttpError(401, 'Your session is no longer valid.');
    }

    req.user = user;
    next();
  };
}

module.exports = requireAuth;
