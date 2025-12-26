import { useState, useEffect } from "react";

// Track onboarding state in localStorage
const ONBOARDING_KEY = "bingo_onboarding";

interface OnboardingState {
  hasCompletedFirstGoal: boolean;
  hasAddedFirstFriend: boolean;
  hasSeenFeedIntro: boolean;
}

const defaultState: OnboardingState = {
  hasCompletedFirstGoal: false,
  hasAddedFirstFriend: false,
  hasSeenFeedIntro: false,
};

export function useOnboarding() {
  const [state, setState] = useState<OnboardingState>(defaultState);

  // Load from localStorage on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem(ONBOARDING_KEY);
      if (stored) {
        try {
          setState(JSON.parse(stored));
        } catch (e) {
          console.error("Failed to parse onboarding state:", e);
        }
      }
    }
  }, []);

  // Save to localStorage whenever state changes
  const updateState = (updates: Partial<OnboardingState>) => {
    const newState = { ...state, ...updates };
    setState(newState);
    if (typeof window !== "undefined") {
      localStorage.setItem(ONBOARDING_KEY, JSON.stringify(newState));
    }
  };

  return {
    ...state,
    markFirstGoalCompleted: () => updateState({ hasCompletedFirstGoal: true }),
    markFirstFriendAdded: () => updateState({ hasAddedFirstFriend: true }),
    markFeedIntroSeen: () => updateState({ hasSeenFeedIntro: true }),
  };
}
