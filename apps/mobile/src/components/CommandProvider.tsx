import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef } from 'react';
import { Modal, TextInput, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { commandMachine, snapshotPath, useActor, useAgentPublish } from '@poker/state';
import { Hairline, Text, useTheme, Pressable } from '@poker/design';

/**
 * The command palette: the product's answer to "where is that screen".
 *
 * It is a machine, not a modal with state, because a palette has the densest
 * keyboard contract in the app and the fastest way to be wrong twice: run a
 * command while another is committing, or let the selection point past the
 * results after a keystroke.
 */

interface Command {
  readonly id: string;
  readonly label: string;
  readonly detail: string;
  readonly keywords: string;
  readonly run: () => void;
}

interface CommandApi {
  open: () => void;
}

const CommandContext = createContext<CommandApi>({ open: () => {} });

export function useCommand(): CommandApi {
  return useContext(CommandContext);
}

export function CommandProvider({ children }: { children: React.ReactNode }) {
  const theme = useTheme();
  const router = useRouter();
  const [snapshot, send] = useActor(commandMachine);
  // The query lives in the machine and nowhere else. Two copies (a `useState`
  // mirror) is how a palette ends up filtering one string and showing another.
  const query = snapshot.context.query;
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const ranRef = useRef<string | null>(null);

  const close = useCallback(() => {
    send({ type: 'CLOSE' });
  }, [send]);

  const open = useCallback(() => {
    ranRef.current = null;
    send({ type: 'OPEN' });
  }, [send]);

  const commands = useMemo<Command[]>(() => {
    const go = (href: Href) => () => {
      router.push(href);
    };
    return [
      { id: 'drill-equity', label: 'equity drill', detail: 'math · 10 questions', keywords: 'equity share train', run: go({ pathname: '/drill/[mode]', params: { mode: 'equity' } }) },
      { id: 'drill-pot-odds', label: 'pot odds drill', detail: 'math · 10 questions', keywords: 'pot odds price call train', run: go({ pathname: '/drill/[mode]', params: { mode: 'potOdds' } }) },
      { id: 'drill-outs', label: 'outs drill', detail: 'math · 10 questions', keywords: 'outs draw count train', run: go({ pathname: '/drill/[mode]', params: { mode: 'outs' } }) },
      { id: 'drill-hand-rank', label: 'hand rank drill', detail: 'reading · 10 questions', keywords: 'hand rank reading train', run: go({ pathname: '/drill/[mode]', params: { mode: 'handRank' } }) },
      { id: 'drill-best-hand', label: 'best hand drill', detail: 'reading · 10 questions', keywords: 'showdown winner train', run: go({ pathname: '/drill/[mode]', params: { mode: 'bestHand' } }) },
      { id: 'drill-preflop', label: 'preflop drill', detail: 'ranges · 10 questions', keywords: 'preflop range open fold train', run: go({ pathname: '/drill/[mode]', params: { mode: 'preflop' } }) },
      { id: 'learn', label: 'lessons', detail: '17 guided lessons', keywords: 'learn study tutorial', run: go('/learn') },
      { id: 'gameplan', label: 'gameplan', detail: 'ranges by position', keywords: 'range grid gto chart', run: go('/gameplan') },
      { id: 'odds', label: 'odds calculator', detail: 'equity for any board', keywords: 'calculator equity odds', run: go('/odds') },
      { id: 'progress', label: 'progress', detail: 'level, streak and accuracy', keywords: 'stats account settings appearance', run: go('/progress') },
      { id: 'inspector', label: 'inspector', detail: 'live machine state for agents', keywords: 'agent ax debug machines state', run: go('/inspector') },
      { id: 'system', label: 'design system', detail: 'tokens, type, primitives', keywords: 'tokens typography spacing components', run: go('/system') },
    ];
  }, [router]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return commands;
    return commands.filter((command) => `${command.label} ${command.detail} ${command.keywords}`.toLowerCase().includes(needle));
  }, [commands, query]);

  const selected = filtered[Math.min(snapshot.context.index, Math.max(filtered.length - 1, 0))];

  // Run exactly once, after the machine has committed the choice.
  useEffect(() => {
    if (snapshot.value !== 'executing') return;
    const id = snapshot.context.executed;
    if (!id || ranRef.current === id) return;
    ranRef.current = id;
    const command = commands.find((candidate) => candidate.id === id);
    command?.run();
  }, [snapshot.value, snapshot.context.executed, commands]);

  // Keyboard: one listener, because a palette that only works with a mouse is a
  // menu. Cmd/Ctrl-K opens from anywhere; arrows and enter belong to the list.
  useEffect(() => {
    const isWeb = typeof window !== 'undefined' && typeof window.addEventListener === 'function';
    if (!isWeb) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        open();
        return;
      }
      if (snapshot.value === 'closed') return;
      if (event.key === 'Escape') {
        event.preventDefault();
        close();
      }
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        send({ type: 'MOVE', delta: event.key === 'ArrowDown' ? 1 : -1, count: filtered.length });
      }
      if (event.key === 'Enter' && selected) {
        event.preventDefault();
        send({ type: 'RUN', id: selected.id });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [snapshot.value, filtered.length, selected, send, close, open]);

  useAgentPublish('command', snapshotPath(snapshot.value), {
    query,
    results: filtered.length,
  });

  const visible = snapshot.value !== 'closed';

  return (
    <CommandContext.Provider value={{ open }}>
      {children}
      <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
        <Pressable
          accessibilityLabel="close command palette"
          onPress={close}
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', paddingTop: 96, paddingHorizontal: 20 }}
        >
          <Pressable
            onPress={(event) => event.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 520,
              alignSelf: 'center',
              backgroundColor: theme.colors.surface,
              borderRadius: theme.radii.lg,
              borderWidth: 1,
              borderColor: theme.colors.borderStrong,
              overflow: 'hidden',
            }}
          >
            <TextInput
              ref={inputRef}
              autoFocus
              value={query}
              onChangeText={(text) => send({ type: 'CHANGE', query: text })}
              placeholder="jump to a drill, lesson or tool"
              placeholderTextColor={theme.colors.textTertiary}
              accessibilityLabel="command search"
              style={{
                padding: theme.space[4],
                fontSize: theme.type.body.size,
                color: theme.colors.text,
                borderBottomWidth: 1,
                borderBottomColor: theme.colors.border,
              }}
            />
            <View>
              {filtered.length === 0 ? (
                <View style={{ padding: theme.space[4] }}>
                  <Text variant="footnote" tone="secondary">
                    nothing matches that. try &ldquo;equity&rdquo; or &ldquo;range&rdquo;.
                  </Text>
                </View>
              ) : (
                filtered.slice(0, 8).map((command, index) => {
                  const active = index === snapshot.context.index;
                  return (
                    <Pressable
                      key={command.id}
                      accessibilityRole="button"
                      accessibilityLabel={`${command.label}, ${command.detail}`}
                      onPress={() => send({ type: 'RUN', id: command.id })}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        paddingHorizontal: theme.space[4],
                        paddingVertical: theme.space[3],
                        backgroundColor: active ? theme.colors.surfaceSunken : 'transparent',
                      }}
                    >
                      <View style={{ gap: 1 }}>
                        <Text variant="bodyStrong">{command.label}</Text>
                        <Text variant="caption" tone="tertiary">
                          {command.detail}
                        </Text>
                      </View>
                      <Text variant="micro" tone="tertiary" caps>
                        {index === 0 ? '⌘1' : ''}
                      </Text>
                    </Pressable>
                  );
                })
              )}
            </View>
            <Hairline />
            <View style={{ padding: theme.space[3], flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text variant="micro" tone="tertiary" caps>
                ↑↓ select · enter run · esc close
              </Text>
              <Text variant="micro" tone="tertiary" caps>
                ⌘K
              </Text>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </CommandContext.Provider>
  );
}
