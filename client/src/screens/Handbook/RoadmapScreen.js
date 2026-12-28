import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, RefreshControl,
  Modal, TextInput, Alert, ActivityIndicator, Image, Pressable
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme/ThemeContext';
import { useAuth } from '../../api/AuthContext';
import api from '../../api/client';
import { ModuleCard } from '../../components/ModuleCard';
import { TactileButton } from '../../components/TactileButton';
import { Ionicons } from '@expo/vector-icons';

const SCHOOL_LOGO = require('../../../assets/school_logo.png');

export const RoadmapScreen = ({ navigation }) => {
  const { theme, isDark } = useTheme();
  const { studentProfile, upgradeMatric, refreshProfile } = useAuth();
  const insets = useSafeAreaInsets();

  const [modules, setModules] = useState([]);
  const [progressSummary, setProgressSummary] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);

  // Matric Upgrade Modal State
  const [upgradeModalVisible, setUpgradeModalVisible] = useState(false);
  const [newMatricNumber, setNewMatricNumber] = useState('');
  const [upgrading, setUpgrading] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [modRes, progRes] = await Promise.all([
        api.get('/handbook/modules/'),
        api.get('/handbook/progress/'),
      ]);
      setModules(modRes.data);
      setProgressSummary(progRes.data);
      await refreshProfile();
    } catch (e) {
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [refreshProfile]);

  useEffect(() => {
    loadData();
    const unsubscribe = navigation.addListener('focus', loadData);
    return unsubscribe;
  }, [navigation, loadData]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const handleModulePress = (module) => {
    navigation.navigate('ModuleReader', { moduleId: module.id, moduleOrder: module.order });
  };

  const handleMatricRequiredPress = () => {
    setUpgradeModalVisible(true);
  };

  const handleExecuteUpgrade = async () => {
    if (!newMatricNumber.trim()) {
      Alert.alert('Required', 'Please enter your official university matriculation number.');
      return;
    }

    try {
      setUpgrading(true);
      const res = await upgradeMatric(newMatricNumber.trim());
      setUpgradeModalVisible(false);
      setNewMatricNumber('');
      Alert.alert(
        'Congratulations',
        `${res.message}\n\n+50 XP Milestone bonus awarded! Module 4 is now unlocked.`
      );
      loadData();
    } catch (err) {
      const msg = err.response?.data?.matric_number?.[0] ||
                  err.response?.data?.error ||
                  'Failed to update matriculation number. Please verify the format.';
      Alert.alert('Update Failed', msg);
    } finally {
      setUpgrading(false);
    }
  };

  if (loading && !refreshing) {
    return (
      <View style={[styles.center, { backgroundColor: theme.surface }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  const completionPercent = progressSummary?.overall_progress_percent || 0;
  const isTempId = studentProfile?.id_type === 'TEMP_ID';

  return (
    <View style={[styles.container, { backgroundColor: theme.surface }]}>
      {/* Top App Bar */}
      <View style={[styles.topBar, { backgroundColor: theme.card, borderBottomColor: theme.cardBorder, paddingTop: Math.max(insets.top, 12) + 8 }]}>
        <View style={styles.topBarLeft}>
          <View style={[styles.miniCrest, { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: theme.cardBorder, padding: 3 }]}>
            <Image source={SCHOOL_LOGO} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
          </View>
          <View>
            <Text style={[styles.appName, { color: theme.primary }]}>HandbookNWU</Text>
            <Text style={[styles.facultyTag, { color: theme.textMuted }]}>FACULTY OF COMPUTING</Text>
          </View>
        </View>

        <View style={styles.topBarRight}>
          <Pressable
            onPress={() => {
              const days = studentProfile?.current_streak || 1;
              Alert.alert(
                'Daily Study Streak',
                `You have been active for ${days} consecutive ${days === 1 ? 'day' : 'days'}.\n\nStudy across 3 consecutive days to unlock the 3-Day Quest Streak badge (+30 XP).`
              );
            }}
            style={({ pressed }) => [
              styles.statChip,
              { backgroundColor: isDark ? '#78350F' : '#FEF3C7', opacity: pressed ? 0.75 : 1 }
            ]}
          >
            <Ionicons name="flame" size={13} color={isDark ? '#FDE68A' : '#B45309'} />
            <Text style={[styles.statChipText, { color: isDark ? '#FDE68A' : '#92400E' }]}>
              {studentProfile?.current_streak || 1}d streak
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              const xp = studentProfile?.total_xp || 0;
              Alert.alert(
                'Experience Points (XP)',
                `Total XP: ${xp} XP\n\nEarn XP by passing handbook module quizzes (≥70%), linking your official matriculation number (+50 XP), unlocking milestone badges, and downloading past questions (+15 XP).`
              );
            }}
            style={({ pressed }) => [
              styles.statChip,
              { backgroundColor: isDark ? '#064E3B' : '#DCFCE7', opacity: pressed ? 0.75 : 1 }
            ]}
          >
            <Ionicons name="sparkles" size={12} color={isDark ? '#6EE7B7' : '#15803D'} />
            <Text style={[styles.statChipText, { color: isDark ? '#6EE7B7' : '#15803D' }]}>
              {studentProfile?.total_xp || 0} XP
            </Text>
          </Pressable>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        showsVerticalScrollIndicator={false}
      >
        {/* Progress & Orientation Status Card */}
        <View style={[styles.overviewCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <View style={styles.progressCircleContainer}>
            <View style={[styles.progressCircleOuter, { borderColor: theme.primaryContainer }]}>
              <Text style={[styles.progressCircleNumber, { color: theme.primary }]}>
                {completionPercent}%
              </Text>
            </View>
          </View>

          <View style={styles.overviewText}>
            <Text style={[styles.overviewTitle, { color: theme.textPrimary }]}>
              Handbook Mastery Track
            </Text>
            <Text style={[styles.overviewSub, { color: theme.textSecondary }]}>
              {progressSummary?.completed_modules || 0} of {progressSummary?.total_modules || 5} Modules Passed (≥70%)
            </Text>

            {isTempId && (
              <View style={[styles.tempIdWarning, { backgroundColor: isDark ? '#43210030' : '#FEF3C7' }]}>
                <Ionicons name="alert-circle" size={14} color={theme.secondary} />
                <Text style={[styles.tempIdWarningText, { color: theme.secondary }]}>
                  Enrolled via Temporary ID: {studentProfile?.identifier}
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Temporary ID Upgrade Banner */}
        {isTempId && (
          <View style={[styles.upgradeBanner, { backgroundColor: isDark ? '#171F33' : '#FEF3C7', borderColor: theme.secondary }]}>
            <View style={styles.upgradeBannerContent}>
              <Ionicons name="school-outline" size={22} color={theme.secondary} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.upgradeBannerTitle, { color: theme.secondary }]}>
                  Matriculation Upgrade Required
                </Text>
                <Text style={[styles.upgradeBannerDesc, { color: theme.textSecondary }]}>
                  Link your official matric number to unlock Module 4 and certification.
                </Text>
              </View>
            </View>
            <TactileButton
              title="Link Matric Number (+50 XP)"
              variant="secondary"
              onPress={() => setUpgradeModalVisible(true)}
              style={{ marginTop: 8 }}
            />
          </View>
        )}

        {/* Pathway Header */}
        <View style={styles.pathwayHeader}>
          <Text style={[styles.pathwayTitle, { color: theme.textPrimary }]}>
            Course Modules
          </Text>
          <Text style={[styles.pathwaySub, { color: theme.textMuted }]}>
            Score ≥ 70% on each quiz to unlock the next module
          </Text>
        </View>

        {/* Module Pathway Cards List */}
        {modules.map((m) => (
          <ModuleCard
            key={m.id}
            module={m}
            onPress={handleModulePress}
            onMatricRequiredPress={handleMatricRequiredPress}
          />
        ))}
      </ScrollView>

      {/* Matriculation Upgrade Popup Modal */}
      <Modal
        visible={upgradeModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setUpgradeModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
            <View style={styles.modalHeader}>
              <View style={[styles.modalIcon, { backgroundColor: theme.primaryContainer }]}>
                <Ionicons name="ribbon" size={24} color="#FFFFFF" />
              </View>
              <Text style={[styles.modalTitle, { color: theme.textPrimary }]}>
                Link Official Matric Number
              </Text>
              <Text style={[styles.modalDesc, { color: theme.textSecondary }]}>
                Northwest University issues certificates strictly to verified matriculation numbers. Updating will unlock Module 4 immediately!
              </Text>
            </View>

            <View style={styles.modalInputGroup}>
              <Text style={[styles.modalInputLabel, { color: theme.textPrimary }]}>
                Official Matriculation Number
              </Text>
              <TextInput
                value={newMatricNumber}
                onChangeText={setNewMatricNumber}
                placeholder="e.g. UG22SEN1031"
                placeholderTextColor={theme.textMuted}
                autoCapitalize="characters"
                style={[
                  styles.modalInput,
                  { backgroundColor: theme.inputBg, borderColor: theme.inputBorder, color: theme.textPrimary }
                ]}
              />
            </View>

            <TactileButton
              title={upgrading ? 'Upgrading...' : 'Verify & Unlock Module 4'}
              icon={<Ionicons name="school-outline" size={17} color="#FFFFFF" />}
              onPress={handleExecuteUpgrade}
              disabled={upgrading}
              style={{ marginTop: 8 }}
            />

            <TactileButton
              title="Cancel"
              variant="ghost"
              onPress={() => setUpgradeModalVisible(false)}
              style={{ marginTop: 4 }}
            />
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  topBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  miniCrest: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniCrestText: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 16,
  },
  appName: {
    fontSize: 15,
    fontWeight: '800',
  },
  facultyTag: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  topBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    gap: 4,
  },
  flameIcon: {
    fontSize: 12,
  },
  statChipText: {
    fontSize: 11,
    fontWeight: '800',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 30,
  },
  overviewCard: {
    flexDirection: 'row',
    padding: 16,
    borderRadius: 20,
    borderWidth: 1.5,
    alignItems: 'center',
    gap: 16,
    marginBottom: 14,
  },
  progressCircleContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressCircleOuter: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressCircleNumber: {
    fontSize: 14,
    fontWeight: '900',
  },
  overviewText: {
    flex: 1,
  },
  overviewTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  overviewSub: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  tempIdWarning: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  tempIdWarningText: {
    fontSize: 9,
    fontWeight: '700',
  },
  upgradeBanner: {
    padding: 14,
    borderRadius: 16,
    borderWidth: 1.5,
    marginBottom: 16,
  },
  upgradeBannerContent: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  upgradeBannerTitle: {
    fontSize: 12,
    fontWeight: '800',
  },
  upgradeBannerDesc: {
    fontSize: 10,
    lineHeight: 14,
    marginTop: 2,
  },
  pathwayHeader: {
    marginBottom: 8,
  },
  pathwayTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  pathwaySub: {
    fontSize: 11,
    marginTop: 1,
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
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
  },
  modalHeader: {
    alignItems: 'center',
    textAlign: 'center',
    marginBottom: 16,
  },
  modalIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 4,
  },
  modalDesc: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 16,
  },
  modalInputGroup: {
    marginBottom: 14,
  },
  modalInputLabel: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
  },
  modalInput: {
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    fontWeight: '700',
  },
});

