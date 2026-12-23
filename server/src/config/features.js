export const FEATURES = Object.freeze({
  knowledge: Object.freeze({ minimumRole: 'ROOT' }),
  setupLab: Object.freeze({ minimumRole: 'ROOT' }),
  evaluationReadiness: Object.freeze({ minimumRole: 'ROOT' }),
  administration: Object.freeze({ minimumRole: 'ADMIN' }),
});

const ROLE_RANK = Object.freeze({ USER: 1, ADMIN: 2, ROOT: 3 });

export function isFeatureRoleAllowed(featureId, role) {
  const feature = FEATURES[featureId];
  if (!feature) return true;
  return ROLE_RANK[role] >= ROLE_RANK[feature.minimumRole];
}
