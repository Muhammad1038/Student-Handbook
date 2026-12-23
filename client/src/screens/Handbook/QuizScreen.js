import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Pressable,
  ActivityIndicator, Alert, Modal
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme/ThemeContext';
import { useAuth } from '../../api/AuthContext';
import api from '../../api/client';
import { TactileButton } from '../../components/TactileButton';
import { Ionicons } from '@expo/vector-icons';

export const QuizScreen = ({ route, navigation }) => {
  const { moduleId, moduleTitle, moduleOrder } = route.params;
  const { theme, isDark } = useTheme();
  const { refreshProfile } = useAuth();
  const insets = useSafeAreaInsets();

  const [quizData, setQuizData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({}); // { questionId: optionId }
  const [checkedResults, setCheckedResults] = useState({});   // { questionId: { is_correct, correct_option_id, correct_label, explanation } }
  const [checkingQuestionId, setCheckingQuestionId] = useState(null);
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
      setCurrentIndex(0);
      setSelectedAnswers({});
      setCheckedResults({});
    } catch (err) {
      const msg = err.response?.data?.detail || 'Unable to load quiz.';
      Alert.alert('Quiz Notice', msg, [
        { text: 'Back', onPress: () => navigation.goBack() }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectOption = async (questionId, optionId) => {
    // Lock option once checked in the current attempt (prevents trial-and-error guessing)
    if (checkedResults[questionId] || checkingQuestionId === questionId) {
      return;
    }

    setSelectedAnswers(prev => ({
      ...prev,
      [questionId]: optionId,
    }));

    try {
      setCheckingQuestionId(questionId);
      const res = await api.post(`/handbook/modules/${moduleId}/quiz/check-answer/`, {
        question_id: questionId,
        selected_option_id: optionId,
      });
      setCheckedResults(prev => ({
        ...prev,
        [questionId]: res.data,
      }));
    } catch (err) {
      const msg = err.response?.data?.detail || 'Could not verify answer. Please try again.';
      Alert.alert('Check Failed', msg);
    } finally {
      setCheckingQuestionId(null);
    }
  };

  const handleSubmitQuiz = async () => {
    const questions = quizData?.questions || [];
    const firstUnansweredIdx = questions.findIndex(q => !selectedAnswers[q.id]);

    if (firstUnansweredIdx !== -1) {
      const answeredCount = Object.keys(selectedAnswers).length;
      Alert.alert(
        'Incomplete Quiz',
        `You have answered ${answeredCount} of ${questions.length} questions. Jumping to Question ${firstUnansweredIdx + 1}.`,
        [{ text: 'Go to Question', onPress: () => setCurrentIndex(firstUnansweredIdx) }]
      );
      return;
    }

    const payload = {
      answers: Object.entries(selectedAnswers).map(([qId, optId]) => ({
        question_id: parseInt(qId, 10),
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

  const handleRetake = () => {
    setResultModalVisible(false);
    setSelectedAnswers({});
    setCheckedResults({});
    setCurrentIndex(0);
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: theme.surface }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  const questions = quizData?.questions || [];
  if (!quizData || questions.length === 0) return null;

  const currentQuestion = questions[currentIndex];
  const totalQuestions = questions.length;
  const answeredCount = Object.keys(selectedAnswers).length;
  const feedback = checkedResults[currentQuestion.id];
  const selectedOptId = selectedAnswers[currentQuestion.id];
  const isChecking = checkingQuestionId === currentQuestion.id;
  const progressRatio = ((currentIndex + 1) / totalQuestions) * 100;
  const isLastQuestion = currentIndex === totalQuestions - 1;

  // Palette for immediate MOOC red/green feedback
  const greenBg = isDark ? '#064E3B' : '#DCFCE7';
  const greenBorder = isDark ? '#34D399' : '#16A34A';
  const greenText = isDark ? '#A7F3D0' : '#15803D';

  const redBg = isDark ? '#7F1D1D' : '#FEE2E2';
  const redBorder = isDark ? '#F87171' : '#DC2626';
  const redText = isDark ? '#FECACA' : '#B91C1C';

  return (
    <View style={[styles.container, { backgroundColor: theme.surface }]}>
      {/* MOOC Top Bar */}
      <View style={[styles.topBar, { backgroundColor: theme.card, borderBottomColor: theme.cardBorder, paddingTop: Math.max(insets.top, 12) + 8 }]}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="close" size={22} color={theme.textPrimary} />
        </Pressable>
        <View style={styles.headerTitleWrap}>
          <Text style={[styles.headerSub, { color: theme.primary }]}>
            MODULE {moduleOrder} • GRADED QUIZ
          </Text>
          <Text style={[styles.headerTitle, { color: theme.textPrimary }]} numberOfLines={1}>
            {moduleTitle}
          </Text>
        </View>
        <View style={[styles.passThresholdBadge, { backgroundColor: isDark ? '#064E3B' : '#DCFCE7' }]}>
          <Text style={[styles.passThresholdText, { color: greenText }]}>
            ≥{Math.round(quizData.pass_percentage || 70)}% Pass
          </Text>
        </View>
      </View>

      {/* MOOC Progress Bar & Stepper */}
      <View style={[styles.progressHeader, { backgroundColor: theme.card, borderBottomColor: theme.cardBorder }]}>
        <View style={styles.progressMetaRow}>
          <Text style={[styles.progressCounter, { color: theme.textPrimary }]}>
            Question {currentIndex + 1} of {totalQuestions}
          </Text>
          <Text style={[styles.answeredCounter, { color: theme.textMuted }]}>
            {answeredCount}/{totalQuestions} Answered
          </Text>
        </View>

        <View style={[styles.progressTrack, { backgroundColor: isDark ? '#1E293B' : '#E2E8F0' }]}>
          <View
            style={[
              styles.progressFill,
              { width: `${progressRatio}%`, backgroundColor: theme.primaryContainer }
            ]}
          />
        </View>

        {/* Quick Question Step Dots */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.stepDotsRow}
        >
          {questions.map((q, idx) => {
            const qFeedback = checkedResults[q.id];
            const isActive = idx === currentIndex;
            let dotBg = isDark ? '#1E293B' : '#F1F5F9';
            let dotBorder = theme.cardBorder;
            let dotText = theme.textMuted;

            if (qFeedback) {
              dotBg = qFeedback.is_correct ? greenBg : redBg;
              dotBorder = qFeedback.is_correct ? greenBorder : redBorder;
              dotText = qFeedback.is_correct ? greenText : redText;
            }
            if (isActive) {
              dotBorder = theme.primary;
              if (!qFeedback) {
                dotBg = theme.primaryContainer;
                dotText = '#FFFFFF';
              }
            }

            return (
              <Pressable
                key={q.id}
                onPress={() => setCurrentIndex(idx)}
                style={[
                  styles.stepDot,
                  { backgroundColor: dotBg, borderColor: dotBorder },
                  isActive && styles.stepDotActive,
                ]}
              >
                <Text style={[styles.stepDotText, { color: dotText }]}>
                  {idx + 1}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Single-Question Page Content */}
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={[styles.questionCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <View style={styles.questionHeader}>
            <View style={[styles.qBadge, { backgroundColor: theme.primaryContainer }]}>
              <Text style={styles.qBadgeText}>Q{currentIndex + 1}</Text>
            </View>
            <Text style={[styles.questionText, { color: theme.textPrimary }]}>
              {currentQuestion.text}
            </Text>
          </View>

          {/* 4 Option Rows */}
          <View style={styles.optionsList}>
            {currentQuestion.options?.map((opt) => {
              const isSelected = selectedOptId === opt.id;
              const isCorrectOption = feedback && feedback.correct_option_id === opt.id;
              const isWrongSelected = feedback && isSelected && !feedback.is_correct;
              const isRightSelected = feedback && isSelected && feedback.is_correct;

              let itemBg = theme.surface;
              let itemBorder = theme.cardBorder;
              let badgeBg = 'transparent';
              let badgeBorder = theme.cardBorder;
              let badgeText = theme.textSecondary;
              let labelText = theme.textPrimary;
              let statusIcon = null;

              if (isRightSelected || (feedback && isCorrectOption)) {
                itemBg = greenBg;
                itemBorder = greenBorder;
                badgeBg = greenBorder;
                badgeBorder = greenBorder;
                badgeText = '#FFFFFF';
                labelText = greenText;
                statusIcon = <Ionicons name="checkmark-circle" size={20} color={greenBorder} />;
              } else if (isWrongSelected) {
                itemBg = redBg;
                itemBorder = redBorder;
                badgeBg = redBorder;
                badgeBorder = redBorder;
                badgeText = '#FFFFFF';
                labelText = redText;
                statusIcon = <Ionicons name="close-circle" size={20} color={redBorder} />;
              } else if (isSelected) {
                itemBg = isDark ? '#006A4E30' : '#DCFCE740';
                itemBorder = theme.primaryContainer;
                badgeBg = theme.primaryContainer;
                badgeBorder = theme.primaryContainer;
                badgeText = '#FFFFFF';
                labelText = theme.primary;
              }

              return (
                <Pressable
                  key={opt.id}
                  onPress={() => handleSelectOption(currentQuestion.id, opt.id)}
                  disabled={!!feedback || isChecking}
                  style={[
                    styles.optionItem,
                    { backgroundColor: itemBg, borderColor: itemBorder },
                  ]}
                >
                  <View
                    style={[
                      styles.optLabelBox,
                      { backgroundColor: badgeBg, borderColor: badgeBorder },
                    ]}
                  >
                    <Text style={[styles.optLabelText, { color: badgeText }]}>
                      {opt.label}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.optText,
                      { color: labelText },
                      (isSelected || isCorrectOption) && { fontWeight: '700' },
                    ]}
                  >
                    {opt.text}
                  </Text>
                  {isChecking && isSelected ? (
                    <ActivityIndicator size="small" color={theme.primary} />
                  ) : (
                    statusIcon
                  )}
                </Pressable>
              );
            })}
          </View>

          {/* Immediate Feedback & Reason Box Below Question */}
          {feedback && (
            <View
              style={[
                styles.feedbackBox,
                {
                  backgroundColor: feedback.is_correct ? greenBg : redBg,
                  borderColor: feedback.is_correct ? greenBorder : redBorder,
                },
              ]}
            >
              <View style={styles.feedbackHeader}>
                <Ionicons
                  name={feedback.is_correct ? 'checkmark-circle' : 'alert-circle'}
                  size={18}
                  color={feedback.is_correct ? greenBorder : redBorder}
                />
                <Text
                  style={[
                    styles.feedbackTitle,
                    { color: feedback.is_correct ? greenText : redText },
                  ]}
                >
                  {feedback.is_correct
                    ? 'Correct!'
                    : `Incorrect — Correct answer is ${feedback.correct_label}`}
                </Text>
              </View>

              {!!feedback.explanation && (
                <Text
                  style={[
                    styles.feedbackReason,
                    { color: feedback.is_correct ? greenText : redText },
                  ]}
                >
                  <Text style={{ fontWeight: '800' }}>
                    {feedback.is_correct ? 'Note: ' : 'Reason: '}
                  </Text>
                  {feedback.explanation}
                </Text>
              )}
            </View>
          )}
        </View>
      </ScrollView>

      {/* MOOC Bottom Navigation Footer */}
      <View style={[styles.bottomBar, { backgroundColor: theme.card, borderTopColor: theme.cardBorder, paddingBottom: Math.max(insets.bottom, 14) + 6 }]}>
        <Pressable
          onPress={() => setCurrentIndex(idx => Math.max(0, idx - 1))}
          disabled={currentIndex === 0}
          style={[
            styles.navBtn,
            { borderColor: theme.cardBorder, backgroundColor: theme.surface },
            currentIndex === 0 && { opacity: 0.4 },
          ]}
        >
          <Ionicons name="arrow-back" size={16} color={theme.textPrimary} />
          <Text style={[styles.navBtnText, { color: theme.textPrimary }]}>Previous</Text>
        </Pressable>

        {!isLastQuestion ? (
          <Pressable
            onPress={() => setCurrentIndex(idx => Math.min(totalQuestions - 1, idx + 1))}
            style={[
              styles.navBtnPrimary,
              { backgroundColor: theme.primaryContainer },
            ]}
          >
            <Text style={styles.navBtnPrimaryText}>Next</Text>
            <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
          </Pressable>
        ) : (
          <Pressable
            onPress={handleSubmitQuiz}
            disabled={submitting}
            style={[
              styles.navBtnPrimary,
              { backgroundColor: theme.secondary },
              submitting && { opacity: 0.6 },
            ]}
          >
            <Text style={styles.navBtnPrimaryText}>
              {submitting ? 'Submitting...' : 'Submit Quiz'}
            </Text>
            <Ionicons name="checkmark-done" size={16} color="#FFFFFF" />
          </Pressable>
        )}
      </View>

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
                  Mastery Achieved!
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
                    REWARDS EARNED
                  </Text>
                  <Text style={[styles.rewardItem, { color: theme.textPrimary }]}>
                    • +{resultData?.xp_awarded} XP Awarded
                  </Text>
                  {resultData?.badges_earned?.map((b) => (
                    <Text key={b} style={[styles.rewardItem, { color: theme.primary, fontWeight: '700' }]}>
                      • Badge Unlocked: {b}
                    </Text>
                  ))}
                </View>

                {resultData?.requires_matric_upgrade ? (
                  <View style={[styles.matricPromptBox, { borderColor: theme.secondary }]}>
                    <Text style={[styles.matricPromptTitle, { color: theme.secondary }]}>
                      Orientation Phase 1 Complete
                    </Text>
                    <Text style={[styles.matricPromptDesc, { color: theme.textSecondary }]}>
                      Modules 1–3 are complete. Link your official Matriculation Number to unlock Module 4 and beyond.
                    </Text>
                  </View>
                ) : (
                  <Text style={[styles.nextModuleUnlockedText, { color: theme.primary }]}>
                    Next Module Unlocked on Roadmap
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
                  Bloom's Mastery Learning requires at least 70% to unlock the next module.
                </Text>

                <View style={[styles.adviceBox, { backgroundColor: isDark ? '#222A3D' : '#F1F5F9' }]}>
                  <Text style={[styles.adviceText, { color: theme.textSecondary }]}>
                    Re-read Module {moduleOrder} regulations or review the reasons shown, then retake the quiz.
                  </Text>
                </View>

                <TactileButton
                  title="Retake Quiz"
                  onPress={handleRetake}
                  style={{ marginTop: 12, width: '100%' }}
                />
                <TactileButton
                  title="Re-read Module Regulations"
                  variant="secondary"
                  onPress={() => {
                    setResultModalVisible(false);
                    navigation.goBack();
                  }}
                  style={{ marginTop: 8, width: '100%' }}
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
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  headerTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  passThresholdBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
  },
  passThresholdText: {
    fontSize: 10,
    fontWeight: '800',
  },
  progressHeader: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  progressMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  progressCounter: {
    fontSize: 13,
    fontWeight: '800',
  },
  answeredCounter: {
    fontSize: 12,
    fontWeight: '600',
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 12,
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  stepDotsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  stepDot: {
    width: 32,
    height: 32,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDotActive: {
    borderWidth: 2,
  },
  stepDotText: {
    fontSize: 12,
    fontWeight: '800',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  questionCard: {
    padding: 18,
    borderRadius: 18,
    borderWidth: 1.5,
  },
  questionHeader: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 18,
    alignItems: 'flex-start',
  },
  qBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
  },
  questionText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '800',
    lineHeight: 22,
  },
  optionsList: {
    gap: 10,
  },
  optionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 13,
    borderRadius: 12,
    borderWidth: 1.5,
    gap: 12,
  },
  optLabelBox: {
    width: 28,
    height: 28,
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
    lineHeight: 19,
  },
  feedbackBox: {
    marginTop: 16,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    gap: 6,
  },
  feedbackHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  feedbackTitle: {
    fontSize: 13,
    fontWeight: '800',
    flex: 1,
  },
  feedbackReason: {
    fontSize: 12,
    lineHeight: 18,
  },
  bottomBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    gap: 12,
  },
  navBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 12,
    borderWidth: 1.5,
    minWidth: 115,
  },
  navBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  navBtnPrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 13,
    paddingHorizontal: 22,
    borderRadius: 12,
    minWidth: 135,
  },
  navBtnPrimaryText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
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
