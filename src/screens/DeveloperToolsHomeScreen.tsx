import React, { useCallback } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  TOOL_DEFINITIONS,
  type ToolDefinition,
} from '../features/developerTools';
import type { HomeScreenNavigationProp } from '../navigation/types';

function DeveloperToolsHomeScreen(): React.JSX.Element {
  const navigation = useNavigation<HomeScreenNavigationProp>();

  const openToolDetail = useCallback(
    (toolId: ToolDefinition['id']) => {
      navigation.navigate('ToolDetail', { toolId });
    },
    [navigation],
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        style={styles.screen}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <View style={styles.heroBadge}>
            <Text style={styles.heroBadgeText}>Home</Text>
          </View>
          <Text style={styles.heroTitle}>开发者工具箱</Text>
          <Text style={styles.heroSubtitle}>
            首页只保留功能列表。点击后通过 stack push 进入详情页，由根栈负责展示和返回，
            因此详情页会自然隐藏 tab bar。
          </Text>
          <View style={styles.heroChipRow}>
            <HeroChip label="Native Push" />
            <HeroChip label="隐藏 TabBar" />
            <HeroChip label="功能分屏" />
          </View>
        </View>

        <View style={styles.listHeader}>
          <Text style={styles.listTitle}>功能列表</Text>
          <Text style={styles.listSubtitle}>
            先从这 {TOOL_DEFINITIONS.length} 个高频开发工具开始。
          </Text>
        </View>

        <View style={styles.toolList}>
          {TOOL_DEFINITIONS.map((tool) => (
            <ToolCard
              key={tool.id}
              tool={tool}
              onPress={() => {
                openToolDetail(tool.id);
              }}
            />
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function HeroChip({ label }: { label: string }): React.JSX.Element {
  return (
    <View style={styles.heroChip}>
      <Text style={styles.heroChipText}>{label}</Text>
    </View>
  );
}

function ToolCard({
  tool,
  onPress,
}: {
  tool: ToolDefinition;
  onPress: () => void;
}): React.JSX.Element {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.toolCard,
        pressed && styles.toolCardPressed,
      ]}>
      <View style={styles.toolCardHeader}>
        <View
          style={[
            styles.toolCardBadge,
            { backgroundColor: tool.accentSoft },
          ]}>
          <Text style={[styles.toolCardBadgeText, { color: tool.accentColor }]}>
            {tool.subtitle}
          </Text>
        </View>
        <Text style={styles.toolCardAction}>进入</Text>
      </View>
      <Text style={styles.toolCardTitle}>{tool.title}</Text>
      <Text style={styles.toolCardDescription}>{tool.description}</Text>
      <View style={styles.toolCardPointList}>
        {tool.points.map((point) => (
          <View key={point} style={styles.toolPointRow}>
            <View
              style={[
                styles.toolPointDot,
                { backgroundColor: tool.accentColor },
              ]}
            />
            <Text style={styles.toolPointText}>{point}</Text>
          </View>
        ))}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: '#F3F5F8',
  },
  screen: {
    flex: 1,
    backgroundColor: '#F3F5F8',
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 32,
  },
  hero: {
    borderRadius: 28,
    padding: 22,
    backgroundColor: '#0F172A',
  },
  heroBadge: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  heroBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#E2E8F0',
  },
  heroTitle: {
    marginTop: 16,
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '800',
    color: '#F8FAFC',
  },
  heroSubtitle: {
    marginTop: 12,
    fontSize: 15,
    lineHeight: 24,
    color: '#CBD5E1',
  },
  heroChipRow: {
    marginTop: 18,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  heroChip: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  heroChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#E2E8F0',
  },
  listHeader: {
    marginTop: 18,
    paddingHorizontal: 4,
  },
  listTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#111827',
  },
  listSubtitle: {
    marginTop: 6,
    fontSize: 14,
    color: '#667085',
  },
  toolList: {
    marginTop: 14,
    gap: 14,
  },
  toolCard: {
    borderRadius: 24,
    padding: 20,
    backgroundColor: '#FFFFFF',
    shadowColor: '#0F172A',
    shadowOpacity: 0.05,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 12 },
    elevation: 2,
  },
  toolCardPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.99 }],
  },
  toolCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  toolCardBadge: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  toolCardBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  toolCardAction: {
    fontSize: 13,
    fontWeight: '700',
    color: '#2563EB',
  },
  toolCardTitle: {
    marginTop: 16,
    fontSize: 22,
    fontWeight: '800',
    color: '#111827',
  },
  toolCardDescription: {
    marginTop: 10,
    fontSize: 14,
    lineHeight: 22,
    color: '#667085',
  },
  toolCardPointList: {
    marginTop: 16,
    gap: 10,
  },
  toolPointRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  toolPointDot: {
    width: 8,
    height: 8,
    borderRadius: 999,
    marginRight: 10,
  },
  toolPointText: {
    fontSize: 14,
    color: '#344054',
  },
});

export default DeveloperToolsHomeScreen;
