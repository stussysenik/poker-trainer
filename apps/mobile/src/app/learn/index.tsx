import React from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { Row, Screen, Text, useTheme } from '@poker/design';
import { LESSONS, lessonPosition, type LessonTopic } from '@poker/domain';
import { Panel, Section } from '../../components/Section';

/**
 * The curriculum, as two short lists.
 *
 * Numbering is global and stable: the number beside a lesson is the same number
 * you see in the player, so "lesson 8" means one thing across the product.
 */
export default function LearnIndex() {
  const theme = useTheme();
  const router = useRouter();

  const sections: { topic: LessonTopic; title: string; blurb: string }[] = [
    { topic: 'fundamentals', title: 'the game', blurb: 'rules, seats and hand strength' },
    { topic: 'math', title: 'the maths', blurb: 'prices, equity and expected value' },
  ];

  return (
    <Screen onBack={() => router.back()} title="learn">
      <View style={{ paddingTop: theme.space[2], gap: theme.space[9], paddingBottom: theme.space[8] }}>
        <View style={{ gap: theme.space[3] }}>
          <Text variant="title1">short lessons, then a drill.</Text>
          <Text variant="body" tone="secondary">
            each lesson is three to five steps and ends with the drill that practices it. no lesson is longer than five minutes.
          </Text>
        </View>

        {sections.map((section) => {
          const lessons = LESSONS.filter((lesson) => lesson.topic === section.topic);
          return (
            <Section key={section.topic} title={section.title}>
              <Text variant="footnote" tone="tertiary" style={{ marginTop: -4 }}>
                {section.blurb}
              </Text>
              <Panel style={{ padding: 0, gap: 0 }}>
                {lessons.map((lesson, index) => (
                  <Row
                    key={lesson.id}
                    title={lesson.title}
                    detail={lesson.summary}
                    value={`${lesson.minutes} min`}
                    leading={
                      <Text variant="footnote" tone="tertiary">
                        {lessonPosition(lesson.id)}
                      </Text>
                    }
                    chevron
                    last={index === lessons.length - 1}
                    onPress={() => router.push({ pathname: '/learn/[id]', params: { id: lesson.id } })}
                  />
                ))}
              </Panel>
            </Section>
          );
        })}
      </View>
    </Screen>
  );
}
