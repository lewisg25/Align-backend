const bcrypt = require('bcryptjs');
const User = require('../models/User');
const HttpError = require('../utils/httpError');
const { tierForYears } = require('./relationship');

const BCRYPT_ROUNDS = 12;
// Compared against when the email is unknown, so a login takes the same time
// whether or not the account exists.
const DUMMY_HASH = bcrypt.hashSync('align-timing-equaliser', BCRYPT_ROUNDS);

async function registerUser(data) {
  if (await User.exists({ email: data.email })) {
    throw new HttpError(409, 'An account already exists with that email.');
  }

  return User.create({
    firstName: data.firstName,
    lastName: data.lastName || '',
    email: data.email,
    passwordHash: await bcrypt.hash(data.password, BCRYPT_ROUNDS),
    partnerName: data.partnerName || '',
    yearsMarried: data.yearsMarried,
    relationshipTier: tierForYears(data.yearsMarried),
    ...(data.timezone && { timezone: data.timezone })
  });
}

async function loginUser({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  const valid = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);

  if (!user || !valid) {
    throw new HttpError(401, 'Email or password is incorrect.');
  }
  return user;
}

async function updateProfile(user, changes) {
  Object.assign(user, changes);
  if (changes.yearsMarried !== undefined) {
    user.relationshipTier = tierForYears(changes.yearsMarried);
  }
  await user.save();
  return user;
}

module.exports = { loginUser, registerUser, updateProfile };
