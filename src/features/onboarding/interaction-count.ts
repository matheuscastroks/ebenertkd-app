export const maxOnboardingInteractions = 999;

export function onboardingInteractionsCookie(profileId: string) {
  return `onboarding-clicks-${encodeURIComponent(profileId)}`;
}

export function parseOnboardingInteractions(value: string | undefined) {
  if (!value || !/^\d{1,3}$/.test(value)) return undefined;
  return Number(value);
}
