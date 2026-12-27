import { MatchCriterion, MatchScoreResult, PartnerPreferences, Profile } from '../models/matrimony.models';
import { calculateAge } from './date.utils';

function matchesPreferenceList(list: string[] | null | undefined, value: string | null | undefined): boolean {
  if (!list || list.length === 0) return true;
  if (list.some((item) => item === 'Open to All' || item === 'Any')) return true;
  if (!value) return false;
  return list.some((item) => item.toLowerCase() === value.toLowerCase());
}

/**
 * Computes compatibility percentage (0–100) between a candidate profile and user's partner preferences.
 */
export function computeMatchScore(
  candidate: Profile,
  prefs: PartnerPreferences | null
): MatchScoreResult {
  if (!prefs) {
    return { score: 75, matchedCount: 0, totalCount: 0, criteria: [] };
  }

  const age = calculateAge(candidate.dob);
  const height = candidate.height_cm ?? 0;

  const criteria: MatchCriterion[] = [
    {
      label: 'Age',
      matched: age >= prefs.min_age && age <= prefs.max_age,
      detail: `${prefs.min_age}–${prefs.max_age} yrs`,
    },
    {
      label: 'Marital Status',
      matched: matchesPreferenceList(prefs.marital_statuses, candidate.marital_status),
      detail: prefs.marital_statuses.join(', ') || 'Any',
    },
    {
      label: 'Religion',
      matched: matchesPreferenceList(prefs.religions, candidate.religion),
      detail: prefs.religions.join(', ') || 'Open to All',
    },
    {
      label: 'Community',
      matched: matchesPreferenceList(prefs.communities, candidate.community),
      detail: prefs.communities.join(', ') || 'Open to All',
    },
    {
      label: 'Mother Tongue',
      matched: matchesPreferenceList(prefs.mother_tongues, candidate.mother_tongue),
      detail: prefs.mother_tongues.join(', ') || 'Open to All',
    },
    {
      label: 'Location',
      matched: matchesPreferenceList(prefs.states, candidate.state),
      detail: prefs.states.join(', ') || 'Open to All',
    },
    {
      label: 'Diet',
      matched: matchesPreferenceList(prefs.diets, candidate.diet),
      detail: prefs.diets.join(', ') || 'Open to All',
    },
  ];

  if (height > 0) {
    criteria.push({
      label: 'Height',
      matched: height >= prefs.min_height_cm && height <= prefs.max_height_cm,
      detail: `${prefs.min_height_cm}–${prefs.max_height_cm} cm`,
    });
  }

  if (prefs.min_income_lpa && prefs.min_income_lpa > 0) {
    criteria.push({
      label: 'Income',
      matched: (candidate.annual_income_lpa ?? 0) >= prefs.min_income_lpa,
      detail: `₹${prefs.min_income_lpa}+ LPA`,
    });
  }

  const matchedCount = criteria.filter((c) => c.matched).length;
  const totalCount = criteria.length;
  const score = totalCount > 0 ? Math.round((matchedCount / totalCount) * 100) : 75;

  return { score, matchedCount, totalCount, criteria };
}
