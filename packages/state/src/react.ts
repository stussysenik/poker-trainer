import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import { createActor, type Actor, type AnyActorLogic, type EventFromLogic, type SnapshotFrom } from 'xstate';
import { publishAgentState, getSessionState, getSessionVersion, subscribeAgentState } from './agent';

/**
 * The only React glue the state layer needs.
 *
 * `useActor` subscribes through `useSyncExternalStore`, so a machine update is a
 * React update with no extra context or provider. `useAgentPublish` mirrors the
 * current state into the agent bridge, which is what the inspector reads.
 */

type ActorOptions<TLogic extends AnyActorLogic> = Parameters<typeof createActor<TLogic>>[1];

export function useActor<TLogic extends AnyActorLogic>(
  logic: TLogic,
  options?: ActorOptions<TLogic>,
): readonly [SnapshotFrom<TLogic>, (event: EventFromLogic<TLogic>) => void, Actor<TLogic>] {
  const ref = useRef<Actor<TLogic> | null>(null);
  if (ref.current === null) {
    ref.current = createActor(logic, options);
  }
  const actor = ref.current;

  const subscribe = useCallback(
    (onChange: () => void) => {
      const subscription = actor.subscribe(onChange);
      return () => subscription.unsubscribe();
    },
    [actor],
  );

  const snapshot = useSyncExternalStore(
    subscribe,
    () => actor.getSnapshot(),
    () => actor.getSnapshot(),
  );

  useEffect(() => {
    actor.start();
    return () => {
      actor.stop();
    };
  }, [actor]);

  const send = useCallback((event: EventFromLogic<TLogic>) => actor.send(event), [actor]);

  return [snapshot, send, actor] as const;
}

/**
 * Publishes a machine's state to the agent bridge for the lifetime of the
 * screen. Reading a numeric `state` in the inspector is how an agent (or a
 * developer) knows what actions are valid without guessing from pixels.
 */
export function useAgentPublish(
  id: string,
  state: string,
  detail?: Record<string, string | number | boolean | null>,
): void {
  useEffect(() => {
    publishAgentState(id, state, detail);
  }, [id, state, JSON.stringify(detail ?? {})]);
}

export function useAgentSession() {
  return useSyncExternalStore(subscribeAgentState, getSessionState, getSessionState);
}

export { getSessionVersion };
