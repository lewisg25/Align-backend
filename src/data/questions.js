// Single source of truth for check-in questions. `npm run seed` writes these
// to MongoDB; the question service also falls back to them if the database
// has no questions for a tier yet.

const byTier = {
  '1-3_years': [
    ['Foundation & Discovery', "What is something you've learned about me in the past year that surprised you?"],
    ['Foundation & Discovery', 'What habit of ours do you think strengthens our relationship the most?'],
    ['Foundation & Discovery', 'What is one thing you wish we did more often together?'],
    ['Foundation & Discovery', 'How do you feel most supported by me?'],
    ['Future Planning', "What are three goals you'd like us to accomplish as a couple in the next year?"],
    ['Foundation & Discovery', 'What first attracted you to me, and has that changed?'],
    ['Growth', "What is a challenge we've overcome together that makes you proud?"],
    ['Communication', 'How do you prefer to handle disagreements?'],
    ['Communication', 'What does quality time mean to you?'],
    ['Habits & Traditions', "What is one tradition you'd like us to start together?"],
    ['Future Planning', 'What are your biggest hopes for our future?'],
    ['Connection', 'What makes you feel most appreciated in our relationship?'],
    ['Personal Growth', "What is something you're still learning about yourself through our relationship?"],
    ['Future Planning', 'What financial goal would you like us to work toward together?'],
    ['Communication', 'How can we improve our communication?'],
    ['Experiences', 'What adventure or experience would you like us to have together soon?'],
    ['Connection', 'What are your favorite memories from our relationship so far?'],
    ['Personal Growth', 'What personal goal can I support you with this year?'],
    ['Values', 'What values do you think are most important for our relationship?'],
    ['Values', 'What does a healthy long-term relationship look like to you?']
  ],
  '5-7_years': [
    ['Growth', "How do you think we've changed most as individuals since we met?"],
    ['Growth', 'What part of our relationship are you most proud of today?'],
    ['Connection', 'What helps you feel emotionally connected to me after all these years?'],
    ['Growth', "What is one area where you'd like us to grow as a couple?"],
    ['Maintaining the Spark', 'How can we keep excitement and spontaneity alive in our relationship?'],
    ['Future Planning', 'What shared dream would you still like us to pursue together?'],
    ['Growth', 'What life lesson have you learned through our relationship?'],
    ['Communication', 'How do you think we handle stress differently now compared to earlier years?'],
    ['Habits & Traditions', 'What relationship habit should we strengthen moving forward?'],
    ['Future Planning', 'What does our ideal future look like five years from now?'],
    ['Growth', 'How have your priorities changed since the beginning of our relationship?'],
    ['Connection', 'What is something you miss that we used to do together?'],
    ['Personal Growth', "How can we better support each other's personal growth?"],
    ['Growth', 'What challenge do you think made our relationship stronger?'],
    ['Connection', 'How can we continue showing appreciation for each other in meaningful ways?'],
    ['Trust', 'What role does trust play in our relationship today compared to earlier years?'],
    ['Experiences', 'What new experience would you like us to try together?'],
    ['Future Planning', 'How can we improve our balance between individual goals and shared goals?'],
    ['Values', 'What do you hope people would say about our relationship?'],
    ['Future Planning', 'What would make the next chapter of our relationship even more fulfilling?']
  ],
  other: [
    ['Emotional', 'What is one way you can make your partner feel seen and appreciated today?'],
    ['Future', 'What shared goal would help you feel more aligned right now?'],
    ['Communication', 'What conversation have you been putting off that could bring you closer?']
  ]
};

let nextId = 1;
const questions = Object.entries(byTier).flatMap(([tier, items]) =>
  items.map(([category, text]) => ({ questionId: nextId++, text, category, tier }))
);

module.exports = { questions };
