const { z } = require('zod');

const trimmed = (max) => z.string().trim().max(max);
const email = z
  .string({ error: 'Please enter a valid email address.' })
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: 'Please enter a valid email address.' }));
const years = z.coerce
  .number({ error: 'Please enter how long you have been married.' })
  .min(0, 'Years married cannot be negative.')
  .max(100, 'Years married looks too high.');
const weekIdentifier = z
  .string()
  .regex(/^\d{4}-W\d{2}$/, 'Week identifier must look like 2026-W22.');
const timeZone = z.string().refine((value) => {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}, 'Unknown timezone.');

const register = z
  .object({
    firstName: trimmed(80).optional(),
    lastName: trimmed(80).optional(),
    name: trimmed(160).optional(),
    email,
    password: z
      .string({ error: 'Password is required.' })
      .min(8, 'Password must be at least 8 characters.')
      .max(128, 'Password must be at most 128 characters.'),
    partnerName: trimmed(80).optional(),
    yearsMarried: years,
    timezone: timeZone.optional()
  })
  .transform(({ name, ...data }) => {
    // Accept a single "name" field as well as firstName/lastName.
    const [first = '', ...rest] = (name || '').split(/\s+/).filter(Boolean);
    return {
      ...data,
      firstName: data.firstName || first,
      lastName: data.lastName || rest.join(' ')
    };
  })
  .refine((data) => data.firstName, { message: 'Your name is required.', path: ['firstName'] });

const login = z.object({
  email,
  password: z.string({ error: 'Email and password are required.' }).min(1, 'Email and password are required.')
});

const updateMe = z
  .object({
    firstName: trimmed(80).min(1, 'Your name is required.').optional(),
    lastName: trimmed(80).optional(),
    partnerName: trimmed(80).min(1, 'Partner name is required.').optional(),
    yearsMarried: years.optional(),
    timezone: timeZone.optional()
  })
  .refine((data) => Object.keys(data).length > 0, 'Nothing to update.');

// A single answer. Clients have historically sent the question and answer
// under a few names, so accept them and normalise.
const response = z
  .object({
    questionId: z.union([z.string(), z.number()]).optional(),
    questionKey: z.union([z.string(), z.number()]).optional(),
    questionText: trimmed(1000).optional(),
    text: trimmed(1000).optional(),
    question: trimmed(1000).optional(),
    category: trimmed(100).optional(),
    answerText: trimmed(5000).optional(),
    answer: trimmed(5000).optional(),
    moodScale: z.coerce.number().int().min(1).max(5).optional(),
    answeredAt: z.coerce.date().optional()
  })
  .transform((data) => {
    const questionText = data.questionText || data.text || data.question || '';
    const rawId = data.questionId === undefined ? undefined : String(data.questionId);
    return {
      questionId: rawId && /^[a-f\d]{24}$/i.test(rawId) ? rawId : null,
      questionKey: String(data.questionKey ?? rawId ?? questionText),
      questionText,
      category: data.category || 'Reflection',
      answerText: data.answerText || data.answer || '',
      moodScale: data.moodScale ?? 3,
      answeredAt: data.answeredAt
    };
  })
  .refine((data) => data.questionText && data.answerText, 'Question text and answer text are required.');

const saveResponse = z
  .object({ weekIdentifier: weekIdentifier.optional(), response: z.unknown().optional() })
  .passthrough()
  .transform(({ weekIdentifier: week, response: nested, ...rest }, ctx) => {
    const parsed = response.safeParse(nested && typeof nested === 'object' ? nested : rest);
    if (!parsed.success) {
      parsed.error.issues.forEach((issue) => ctx.addIssue(issue));
      return z.NEVER;
    }
    return { weekIdentifier: week, response: parsed.data };
  });

const submitCheckIn = z.object({
  weekIdentifier: weekIdentifier.optional(),
  responses: z.array(z.unknown()).min(1, 'At least one answered question is required.').max(50)
}).transform(({ weekIdentifier: week, responses }) => ({
  weekIdentifier: week,
  // Unanswered items are skipped rather than rejected, as before.
  responses: responses.map((item) => response.safeParse(item)).filter((r) => r.success).map((r) => r.data)
})).refine((data) => data.responses.length > 0, 'At least one answered question is required.');

const updateResponse = z
  .object({
    questionText: trimmed(1000).min(1, 'Question text is required.').optional(),
    category: trimmed(100).min(1).optional(),
    answerText: trimmed(5000).min(1, 'Answer text is required.').optional(),
    answer: trimmed(5000).min(1, 'Answer text is required.').optional(),
    moodScale: z.coerce.number().int().min(1).max(5).optional()
  })
  .transform(({ answer, ...data }) => ({ ...data, answerText: data.answerText ?? answer }));

const reminder = z
  .object({
    reminderEnabled: z.unknown().optional(),
    enabled: z.unknown().optional(),
    reminderTime: z.string().optional(),
    time: z.string().optional()
  })
  .transform((data) => {
    const raw = data.reminderEnabled ?? data.enabled;
    return {
      // Form posts send "false" as a string; only clear "yes" values count.
      reminderEnabled: raw === undefined ? undefined : [true, 'true', 'on', 1, '1'].includes(raw),
      reminderTime: data.reminderTime ?? data.time
    };
  })
  .refine(
    (data) => data.reminderTime === undefined || /^([01]\d|2[0-3]):[0-5]\d$/.test(data.reminderTime),
    'Reminder time must look like 09:00.'
  );

module.exports = {
  login,
  register,
  reminder,
  saveResponse,
  submitCheckIn,
  updateMe,
  updateResponse,
  weekIdentifier
};
