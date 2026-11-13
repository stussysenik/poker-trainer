/**
 * Persistence port for the poker trainer application.
 *
 * The repository pattern abstracts data storage so screens receive a
 * `TaskRepository` (or `ExerciseRepository`). No component imports
 * SQLite or any storage-specific code outside this package.
 *
 * Adapters: memory (for tests), persistent (SQLite/AsyncStorage),
 * and export/import for data portability.
 */
import { createInitialProgress, type Exercise, type UserProgress } from '@do/domain';

export interface ExerciseRepository {
  /** Get all exercises, optionally filtered by type. */
  getAll: (type?: string) => Promise<Exercise[]>;
  /** Get a single exercise by ID. */
  getById: (id: string) => Promise<Exercise | null>;
  /** Save a new exercise. */
  save: (exercise: Exercise) => Promise<Exercise>;
  /** Update an existing exercise. */
  update: (exercise: Exercise) => Promise<Exercise>;
  /** Delete an exercise. */
  delete: (id: string) => Promise<void>;
  /** Seed with initial exercise set. */
  seed: (exercises: Exercise[]) => Promise<void>;
}

export interface UserProgressRepository {
  /** Get the current user progress. */
  getCurrent: () => Promise<UserProgress>;
  /** Save user progress. */
  save: (progress: UserProgress) => Promise<UserProgress>;
  /** Reset progress to initial state. */
  reset: () => Promise<UserProgress>;
}

/** Memory adapter - for testing and offline-first. */
export class MemoryExerciseRepository implements ExerciseRepository {
  private storage: Map<string, Exercise> = new Map();

  async getAll(type?: string): Promise<Exercise[]> {
    const exercises = Array.from(this.storage.values());
    return type ? exercises.filter((e) => e.type === type) : exercises;
  }

  async getById(id: string): Promise<Exercise | null> {
    return this.storage.get(id) ?? null;
  }

  async save(exercise: Exercise): Promise<Exercise> {
    this.storage.set(exercise.id, exercise);
    return exercise;
  }

  async update(exercise: Exercise): Promise<Exercise> {
    this.storage.set(exercise.id, exercise);
    return exercise;
  }

  async delete(id: string): Promise<void> {
    this.storage.delete(id);
  }

  async seed(exercises: Exercise[]): Promise<void> {
    for (const exercise of exercises) {
      this.storage.set(exercise.id, exercise);
    }
  }
}

/** Memory adapter for user progress. */
export class MemoryUserProgressRepository implements UserProgressRepository {
  private storage = { current: createInitialProgress() };

  async getCurrent(): Promise<UserProgress> {
    return this.storage.current;
  }

  async save(progress: UserProgress): Promise<UserProgress> {
    this.storage.current = progress;
    return progress;
  }

  async reset(): Promise<UserProgress> {
    this.storage.current = createInitialProgress();
    return this.storage.current;
  }
}

/** Exported types for cross-package use. */
export type { Exercise, UserProgress };