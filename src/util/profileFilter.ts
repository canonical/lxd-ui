import type { LxdProfile } from "types/profile";
import { configMatchesQuery, matchesWithNegation } from "util/configQuery";

const matchesQuery = (profile: LxdProfile, lowerQuery: string): boolean => {
  return (
    profile.name.toLowerCase().includes(lowerQuery) ||
    profile.description.toLowerCase().includes(lowerQuery) ||
    configMatchesQuery(profile.config, lowerQuery)
  );
};

// A query starting with "!" matches the profiles that don't match the rest
// of the query, e.g. "!user.team=blue".
export const profileMatchesQuery = (
  profile: LxdProfile,
  query: string,
): boolean => {
  return matchesWithNegation(query, (lowerQuery) =>
    matchesQuery(profile, lowerQuery),
  );
};
