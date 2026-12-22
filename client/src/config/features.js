export const FEATURE_RELEASE = Object.freeze({
  DRAFT: 'draft',
  RELEASED: 'released',
});

export const FEATURES = Object.freeze({
  knowledge: Object.freeze({
    id: 'knowledge',
    route: '/knowledge',
    minimumRole: 'ROOT',
    release: FEATURE_RELEASE.DRAFT,
  }),
  setupLab: Object.freeze({
    id: 'setup-lab',
    route: '/setup-lab',
    minimumRole: 'ROOT',
    release: FEATURE_RELEASE.DRAFT,
  }),
  evaluationReadiness: Object.freeze({
    id: 'evaluation-readiness',
    route: '/evaluation-readiness',
    minimumRole: 'ROOT',
    release: FEATURE_RELEASE.DRAFT,
  }),
  administration: Object.freeze({
    id: 'administration',
    route: '/administration',
    minimumRole: 'ADMIN',
    release: FEATURE_RELEASE.RELEASED,
  }),
});

const ROLE_RANK = Object.freeze({ USER: 1, ADMIN: 2, ROOT: 3 });

export function isFeatureVisible(featureId, role) {
  const feature = FEATURES[featureId];
  if (!feature) return true;
  return ROLE_RANK[role] >= ROLE_RANK[feature.minimumRole];
}

export function isFeatureReleased(featureId) {
  return FEATURES[featureId]?.release === FEATURE_RELEASE.RELEASED;
}

export function getFeature(featureId) {
  return FEATURES[featureId] || null;
}
