import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, ActivityIndicator,
  Pressable, Alert, Modal
} from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { useAuth } from '../../api/AuthContext';
import api from '../../api/client';
import { TactileButton } from '../../components/TactileButton';
import { Ionicons } from '@expo/vector-icons';

export const QuizScreen = ({ route, navigation }) => {
  const { moduleId, moduleTitle, moduleOrder } = route.params;
  const { theme, isDark } = useTheme();
  const { refreshProfile } = useAuth();

  const [quizData, setQuizData] = useState(null);
  const [selectedAnswers, setSelectedAnswers] = useState({}); // { questionId: optionId }
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Result Modal State
  const [resultModalVisible, setResultModalVisible] = useState(false);
  const [resultData, setResultData] = useState(null);

  useEffect(() => {
    fetchQuiz();
  }, [moduleId]);

  const fetchQuiz = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/handbook/modules/${moduleId}/quiz/`);
      setQuizData(res.data);
    } catch (err) {
      const msg = err.response?.data?.detail || 'Unable to load quiz.';
      Alert.alert('Quiz Notice', msg, [
        { text: 'Back', onPress: () => navigation.goBack() }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectOption = (questionId, optionId) => {
    setSelectedAnswers(prev => ({
      ...prev,
      [questionId]: optionId,
    }));
  };

  const handleSubmitQuiz = async () => {
    const questions = quizData?.questions || [];
    const answeredCount = Object.keys(selectedAnswers).length;

    if (answeredCount < questions.length) {
      Alert.alert(
        'Incomplete Quiz',
        `You have answered ${answeredCount} of ${questions.length} questions. Please answer all questions before submitting.`
      );
      return;
    }

    const payload = {
      answers: Object.entries(selectedAnswers).map(([qId, optId]) => ({
        question_id: parseInt(qId),
        selected_option_id: optId,
      })),
    };

    try {
      setSubmitting(true);
      const res = await api.post(`/handbook/modules/${moduleId}/quiz/submit/`, payload);
      setResultData(res.data);
      setResultModalVisible(true);
      await refreshProfile();
    } catch (err) {
      const msg = err.response?.data?.detail || 'Submission failed. Please retry.';
      Alert.alert('Submission Error', msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: theme.surface }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  if (!quizData) return null;

  return (
    <View style={[styles.container, { backgroundColor: theme.surface }]}>
      {/* Top Header */}
      <View style={[styles.topBar, { backgroundColor: theme.card, borderBottomColor: theme.cardBorder }]}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={theme.textPrimary} />
        </Pressable>
        <View style={styles.headerTitleWrap}>
          <Text style={[styles.headerSub, { color: theme.secondary }]}>ASSESSMENT</Text>
          <Text style={[styles.headerTitle, { color: theme.textPrimary }]} numberOfLines={1}>
            {quizData.title}
          </Text>
        </View>
        <View style={styles.passThresholdBadge}>
          <Text style={styles.passThresholdText}>≥70% Pass</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {quizData.questions?.map((q, qIndex) => (
          <View
            key={q.id}
            style={[styles.questionCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}
          >
            <View style={styles.questionHeader}>
              <View style={[styles.qBadge, { backgroundColor: theme.primaryContainer }]}>
                <Text style={styles.qBadgeText}>{qIndex + 1}</Text>
              </View>
              <Text style={[styles.questionText, { color: theme.textPrimary }]}>
                {q.text}
              </Text>
            </View>

            {/* Options */}
            <View style={styles.optionsList}>
              {q.options?.map((opt) => {
                const isSelected = selectedAnswers[q.id] === opt.id;
                return (
                  <Pressable
                    key={opt.id}
                    onPress={() => handleSelectOption(q.id, opt.id)}
                    style={[
                      styles.optionItem,
                      { backgroundColor: theme.surface, borderColor: theme.cardBorder },
                      isSelected && {
                        borderColor: theme.primaryContainer,
                        backgroundColor: isDark ? '#006A4E30' : '#DCFCE740',
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.optLabelBox,
                        { borderColor: isSelected ? theme.primaryContainer : theme.cardBorder },
                        isSelected && { backgroundColor: theme.primaryContainer },
                      ]}
                    >
                      <Text
                        style={[
                          styles.optLabelText,
                          { color: isSelected ? '#FFFFFF' : theme.textSecondary },
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.optText,
                        { color: isSelected ? theme.primary : theme.textPrimary },
                        isSelected && { fontWeight: '700' },
                      ]}
                    >
                      {opt.text}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ))}

        <TactileButton
          title={submitting ? 'Evaluating...' : 'Submit & Check Mastery Score 🎯'}
          onPress={handleSubmitQuiz}
          disabled={submitting}
          style={{ marginTop: 8 }}
        />
      </ScrollView>

      {/* Result Feedback Modal */}
      <Modal visible={resultModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
            {resultData?.passed ? (
              <View style={styles.modalContent}>
                <View style={[styles.resultIconCircle, { backgroundColor: isDark ? '#006A4E' : '#DCFCE7' }]}>
                  <Ionicons name="checkmark-circle" size={48} color={isDark ? '#83D7B4' : '#15803D'} />
                </View>
                <Text style={[styles.resultTitle, { color: isDark ? '#83D7B4' : '#15803D' }]}>
                  Mastery Achieved! 🎉
                </Text>
                <Text style={[styles.resultScore, { color: theme.textPrimary }]}>
                  {resultData?.score_percent}%
                </Text>
                <Text style={[styles.resultSub, { color: theme.textSecondary }]}>
                  {resultData?.correct_count} of {resultData?.total_questions} questions answered correctly (Threshold: ≥70%)
                </Text>

                {/* Rewards Box */}
                <View style={[styles.rewardsBox, { backgroundColor: isDark ? '#171F33' : '#FEF3C750' }]}>
                  <Text style={[styles.rewardsTitle, { color: theme.secondary }]}>
                    ★ REWARDS EARNED
                  </Text>
                  <Text style={[styles.rewardItem, { color: theme.textPrimary }]}>
                    • +{resultData?.xp_awarded} XP Awarded
                  </Text>
                  {resultData?.badges_earned?.map((b) => (
                    <Text key={b} style={[styles.rewardItem, { color: theme.primary, fontWeight: '700' }]}>
                      • Badge Unlocked: {b} 🎓
                    </Text>
                  ))}
                </View>

                {/* Check if Matric Number is Required to Proceed (Module 2 Gate) */}
                {resultData?.requires_matric_upgrade ? (
                  <View style={[styles.matricPromptBox, { borderColor: theme.secondary }]}>
                    <Text style={[styles.matricPromptTitle, { color: theme.secondary }]}>
                      ⚠️ Orientation Phase 1 Complete
                    </Text>
                    <Text style={[styles.matricPromptDesc, { color: theme.textSecondary }]}>
                      Modules 1 & 2 are complete. To unlock Module 3 (Examination Regulations) and qualify for certification, please link your official Northwest University Matriculation Number!
                    </Text>
                  </View>
                ) : (
                  <Text style={[styles.nextModuleUnlockedText, { color: theme.primary }]}>
                    ✓ Next Module Unlocked on Roadmap!
                  </Text>
                )}

                <TactileButton
                  title="Continue to Roadmap →"
                  onPress={() => {
                    setResultModalVisible(false);
                    navigation.navigate('Roadmap');
                  }}
                  style={{ marginTop: 14, width: '100%' }}
                />
              </View>
            ) : (
              <View style={styles.modalContent}>
                <View style={[styles.resultIconCircle, { backgroundColor: isDark ? '#690005' : '#FEE2E2' }]}>
                  <Ionicons name="close-circle" size={48} color={theme.error} />
                </View>
                <Text style={[styles.resultTitle, { color: theme.error }]}>
                  Score Below 70% Threshold
                </Text>
                <Text style={[styles.resultScore, { color: theme.textPrimary }]}>
                  {resultData?.score_percent}%
                </Text>
                <Text style={[styles.resultSub, { color: theme.textSecondary }]}>
                  Bloom's Mastery Learning requires a score of at least 70% to unlock the next module.
                </Text>

                <View style={[styles.adviceBox, { backgroundColor: isDark ? '#222A3D' : '#F1F5F9' }]}>
                  <Text style={[styles.adviceText, { color: theme.textSecondary }]}>
                    💡 Recommendation: Re-read the regulations in Module {moduleOrder} to refresh your understanding, then retake the quiz!
                  </Text>
                </View>

                <TactileButton
                  title="Re-read Module Regulations"
                  variant="secondary"
                  onPress={() => {
                    setResultModalVisible(false);
                    navigation.goBack();
                  }}
                  style={{ marginTop: 14, width: '100%' }}
                />
              </View>
            )}
          </View>
        </View>
      </Modal>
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
    paddingTop: 45,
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
  passThresholdBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    backgroundColor: '#DCFCE7',
  },
  passThresholdText: {
    color: '#15803D',
    fontSize: 10,
    fontWeight: '800',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  questionCard: {
    padding: 16,
    borderRadius: 18,
    borderWidth: 1.5,
    marginBottom: 16,
  },
  questionHeader: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  qBadge: {
    width: 24,
    height: 24,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
  },
  questionText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '800',
    lineHeight: 20,
  },
  optionsList: {
    gap: 8,
  },
  optionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    gap: 12,
  },
  optLabelBox: {
    width: 26,
    height: 26,
    borderRadius: 8,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optLabelText: {
    fontSize: 12,
    fontWeight: '800',
  },
  optText: {
    flex: 1,
    fontSize: 13,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: '#00000080',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    borderRadius: 24,
    padding: 22,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  modalContent: {
    width: '100%',
    alignItems: 'center',
  },
  resultIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  resultTitle: {
    fontSize: 18,
    fontWeight: '900',
    marginBottom: 4,
  },
  resultScore: {
    fontSize: 32,
    fontWeight: '900',
    marginBottom: 4,
  },
  resultSub: {
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 14,
  },
  rewardsBox: {
    width: '100%',
    padding: 12,
    borderRadius: 14,
    marginBottom: 12,
  },
  rewardsTitle: {
    fontSize: 11,
    fontWeight: '800',
    marginBottom: 4,
  },
  rewardItem: {
    fontSize: 12,
    marginVertical: 1,
  },
  matricPromptBox: {
    width: '100%',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1.5,
    backgroundColor: '#FEF3C720',
    marginVertical: 8,
  },
  matricPromptTitle: {
    fontSize: 12,
    fontWeight: '800',
    marginBottom: 4,
  },
  matricPromptDesc: {
    fontSize: 11,
    lineHeight: 15,
  },
  nextModuleUnlockedText: {
    fontSize: 13,
    fontWeight: '800',
    marginVertical: 6,
  },
  adviceBox: {
    width: '100%',
    padding: 12,
    borderRadius: 12,
    marginVertical: 10,
  },
  adviceText: {
    fontSize: 11,
    lineHeight: 16,
  },
});

