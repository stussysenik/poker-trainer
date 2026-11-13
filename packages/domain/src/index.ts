/**
 * Pure product rules adapted for poker trainer.
 * No React, no storage, no I/O. These are testable in isolation.
 *
 * GTO-based range generation, hand ranking logic, odds calculation,
 * and user progress/streak tracking pure functions live here.
 */

export interface Exercise {
  id: string;
  type: 'quiz' | 'hand-ranking' | 'odds' | 'preflop' | 'hand-reading';
  title: string;
  /** GTO-based range or scenario description. */
  scenario: string;
  /** Correct answer(s) for the exercise. */
  correctAnswer: string;
  /** Hints for the user. */
  hints?: string[];
  /** Whether the exercise is locked until previous completed. */
  prerequisites?: string[];
}

export interface UserProgress {
  /** User's current level. */
  level: number;
  /** Experience points. */
  xp: number;
  /** Current winning/losing streak. */
  streak: number;
  /** Maximum streak achieved. */
  maxStreak: number;
  /** Exercises completed. */
  completedExercises: string[];
  /** Exercises in progress. */
  inProgressExercises: string[];
}

/** Create initial user progress state. */
export function createInitialProgress(): UserProgress {
  return {
    level: 1,
    xp: 0,
    streak: 0,
    maxStreak: 0,
    completedExercises: [],
    inProgressExercises: [],
  };
}

/** Add XP and update level/streak. */
export function addXP(progress: UserProgress, amount: number): UserProgress {
  const newXP = progress.xp + amount;
  const newLevel = Math.floor(newXP / 100) + 1;
  const newStreak = progress.completedExercises.length > 0 ? (progress.streak + 1) : 1;
  const newMaxStreak = Math.max(progress.maxStreak, newStreak);

  return {
    ...progress,
    xp: newXP,
    level: newLevel,
    streak: newStreak,
    maxStreak: newMaxStreak,
  };
}

/** Mark an exercise as completed. */
export function completeExercise(
  progress: UserProgress,
  exerciseId: string
): UserProgress {
  const alreadyCompleted = progress.completedExercises.includes(exerciseId);

  if (alreadyCompleted) {
    return progress;
  }

  const newCompleted = [...progress.completedExercises, exerciseId];
  const newInProgress = progress.inProgressExercises.filter((id) => id !== exerciseId);
  const newStreak = addXP(progress, 10).streak;
  const newMaxStreak = Math.max(progress.maxStreak, newStreak);

  return {
    ...progress,
    completedExercises: newCompleted,
    inProgressExercises: newInProgress,
    streak: newStreak,
    maxStreak: newMaxStreak,
  };
}