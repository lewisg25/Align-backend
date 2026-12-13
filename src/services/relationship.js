const TIERS = ['1-3_years', '5-7_years', 'other'];

function tierForYears(years) {
  const value = Number(years);
  if (value >= 1 && value <= 3) return '1-3_years';
  if (value >= 5 && value <= 7) return '5-7_years';
  return 'other';
}

module.exports = { TIERS, tierForYears };
