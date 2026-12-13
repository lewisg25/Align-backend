// The user shape sent to the client. `yearsTogether` mirrors `yearsMarried`
// for older frontend code that still reads it.
function serializeUser(user) {
  return {
    id: user._id.toString(),
    firstName: user.firstName,
    lastName: user.lastName,
    fullName: user.fullName,
    email: user.email,
    avatarUrl: user.avatarUrl,
    partnerId: user.partnerId,
    partnerName: user.partnerName || '',
    yearsMarried: user.yearsMarried,
    yearsTogether: user.yearsMarried,
    relationshipTier: user.relationshipTier,
    isPremium: user.isPremium,
    currentStreak: user.currentStreak,
    longestStreak: user.longestStreak,
    lastCheckInDate: user.lastCheckInDate,
    reminderEnabled: Boolean(user.reminderEnabled),
    reminderTime: user.reminderTime || '09:00',
    timezone: user.timezone,
    createdAt: user.createdAt
  };
}

module.exports = { serializeUser };
