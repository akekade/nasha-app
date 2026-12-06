import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { parseMarkdown, type Inline } from '@/lib/markdown';
import { spacing } from '@/theme';

import { Text } from './Text';

function Runs({ content }: { content: Inline[] }) {
  return content.map((run, i) => (
    <Text key={i} style={run.bold ? styles.bold : undefined}>
      {run.text}
    </Text>
  ));
}

export function Markdown({ source }: { source: string }) {
  const blocks = useMemo(() => parseMarkdown(source), [source]);
  return (
    <View style={styles.container}>
      {blocks.map((block, i) => {
        switch (block.type) {
          case 'heading':
            return (
              <Text key={i} variant={block.level === 1 ? 'heading' : 'subheading'}>
                <Runs content={block.content} />
              </Text>
            );
          case 'paragraph':
            return (
              <Text key={i}>
                <Runs content={block.content} />
              </Text>
            );
          case 'bullets':
          case 'numbered':
            return (
              <View key={i} style={styles.list}>
                {block.items.map((item, j) => (
                  <View key={j} style={styles.item}>
                    <Text color="textMuted" style={styles.marker}>
                      {block.type === 'bullets' ? '•' : `${block.start + j}.`}
                    </Text>
                    <Text style={styles.itemText}>
                      <Runs content={item} />
                    </Text>
                  </View>
                ))}
              </View>
            );
        }
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.md },
  bold: { fontWeight: '700' },
  list: { gap: spacing.sm },
  item: { flexDirection: 'row', gap: spacing.sm },
  marker: { minWidth: 20 },
  itemText: { flex: 1 },
});
