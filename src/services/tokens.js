const jwt = require('jsonwebtoken');

const COOKIE_NAME = 'alignSession';

function createTokens(env) {
  const sign = (user) =>
    jwt.sign({ sub: user._id.toString() }, env.JWT_SECRET, {
      algorithm: 'HS256',
      expiresIn: env.JWT_EXPIRES_IN
    });

  // Throws if the token is invalid or expired.
  const verify = (token) => jwt.verify(token, env.JWT_SECRET, { algorithms: ['HS256'] });

  const cookieOptions = {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.isProduction,
    path: '/'
  };

  const setCookie = (res, token) =>
    res.cookie(COOKIE_NAME, token, { ...cookieOptions, maxAge: 7 * 24 * 60 * 60 * 1000 });

  const clearCookie = (res) => res.clearCookie(COOKIE_NAME, cookieOptions);

  return { COOKIE_NAME, sign, verify, setCookie, clearCookie };
}

module.exports = { createTokens };
