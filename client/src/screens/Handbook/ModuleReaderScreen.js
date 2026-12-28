import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, ActivityIndicator, Alert, Pressable
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme/ThemeContext';
import api from '../../api/client';
import { TactileButton } from '../../components/TactileButton';
import { Ionicons } from '@expo/vector-icons';

export const ModuleReaderScreen = ({ route, navigation }) => {
  const { moduleId, moduleOrder } = route.params;
  const { theme, isDark } = useTheme();
  const insets = useSafeAreaInsets();

  const [moduleData, setModuleData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchModule();
  }, [moduleId]);

  const fetchModule = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/handbook/modules/${moduleId}/`);
      setModuleData(res.data);
    } catch (err) {
      const msg = err.response?.data?.detail || 'Unable to load module.';
      Alert.alert('Module Access Notice', msg, [
        { text: 'Back to Roadmap', onPress: () => navigation.goBack() }
      ]);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: theme.surface }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  if (!moduleData) return null;

  return (
    <View style={[styles.container, { backgroundColor: theme.surface }]}>
      {/* Header */}
      <View style={[styles.topBar, { backgroundColor: theme.card, borderBottomColor: theme.cardBorder, paddingTop: Math.max(insets.top, 12) + 8 }]}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={theme.textPrimary} />
        </Pressable>
        <View style={styles.headerTitleWrap}>
          <Text style={[styles.headerSub, { color: theme.primary }]}>MODULE {moduleData.order}</Text>
          <Text style={[styles.headerTitle, { color: theme.textPrimary }]} numberOfLines={1}>
            {moduleData.title}
          </Text>
        </View>
        <View style={[styles.timerChip, { backgroundColor: isDark ? '#78350F' : '#FEF3C7' }]}>
          <Ionicons name="time-outline" size={12} color={isDark ? '#FDE68A' : '#B45309'} />
          <Text style={[styles.timerText, { color: isDark ? '#FDE68A' : '#B45309' }]}>
            {moduleData.estimated_minutes} min read
          </Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={[styles.scrollContent, { paddingBottom: Math.max(insets.bottom, 24) + 16 }]} showsVerticalScrollIndicator={false}>
        {/* Module Title & Overview */}
        <View style={[styles.bannerCard, { backgroundColor: isDark ? '#171F33' : '#E2E7FF40', borderColor: theme.primaryContainer }]}>
          <Text style={[styles.mainTitle, { color: theme.textPrimary }]}>
            {moduleData.title}
          </Text>
          <Text style={[styles.mainDesc, { color: theme.textSecondary }]}>
            {moduleData.description}
          </Text>
        </View>

        {/* Section Clauses */}
        {moduleData.sections?.map((sec) => (
          <View
            key={sec.id}
            style={[styles.sectionCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}
          >
            <View style={styles.sectionHeader}>
              <View style={[styles.sectionNumber, { backgroundColor: theme.primaryContainer }]}>
                <Text style={styles.sectionNumberText}>{sec.order}</Text>
              </View>
              <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>
                {sec.title}
              </Text>
            </View>
            <Text style={[styles.sectionContent, { color: theme.textSecondary }]}>
              {sec.content}
            </Text>
          </View>
        ))}

        {/* Quiz Prompt Card */}
        {moduleData.has_quiz && (
          <View style={[styles.quizPromptCard, { backgroundColor: isDark ? '#171F33' : '#FEF3C750', borderColor: theme.secondary }]}>
            <View style={styles.quizPromptHeader}>
              <Ionicons name="school" size={24} color={theme.secondary} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.quizPromptTitle, { color: theme.secondary }]}>
                  End-of-Module Quiz
                </Text>
                <Text style={[styles.quizPromptDesc, { color: theme.textSecondary }]}>
                  Bloom's Mastery Rule requires ≥70% score to unlock the next module!
                </Text>
              </View>
            </View>

            <TactileButton
              title="Take Module Quiz Now"
              variant="secondary"
              icon={<Ionicons name="checkmark-done-circle-outline" size={18} color="#FFFFFF" />}
              onPress={() => navigation.navigate('Quiz', {
                moduleId: moduleData.id,
                moduleTitle: moduleData.title,
                moduleOrder: moduleData.order
              })}
              style={{ marginTop: 10 }}
            />
          </View>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  backBtn: {
    padding: 6,
    borderRadius: 8,
  },
  headerTitleWrap: {
    flex: 1,
  },
  headerSub: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  headerTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  timerChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 3,
    backgroundColor: '#FEF3C7',
  },
  timerText: {
    fontSize: 10,
    fontWeight: '800',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  bannerCard: {
    padding: 16,
    borderRadius: 18,
    borderWidth: 1.5,
    marginBottom: 16,
  },
  mainTitle: {
    fontSize: 18,
    fontWeight: '900',
    lineHeight: 24,
    marginBottom: 6,
  },
  mainDesc: {
    fontSize: 12,
    lineHeight: 18,
  },
  sectionCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1.5,
    marginBottom: 14,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  sectionNumber: {
    width: 24,
    height: 24,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionNumberText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
  },
  sectionTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '800',
  },
  sectionContent: {
    fontSize: 13,
    lineHeight: 21,
    textAlign: 'justify',
  },
  quizPromptCard: {
    padding: 16,
    borderRadius: 18,
    borderWidth: 1.5,
    marginTop: 8,
  },
  quizPromptHeader: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  quizPromptTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  quizPromptDesc: {
    fontSize: 11,
    marginTop: 2,
    lineHeight: 15,
  },
});

