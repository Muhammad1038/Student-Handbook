import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Pressable,
  TextInput, Alert, Modal
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme/ThemeContext';
import { useAuth } from '../../api/AuthContext';
import api from '../../api/client';
import { TactileButton } from '../../components/TactileButton';
import { Ionicons } from '@expo/vector-icons';

export const ProfileScreen = ({ navigation }) => {
  const { theme, isDark, themeMode, setThemeMode } = useTheme();
  const { studentProfile, logout, upgradeMatric, refreshProfile } = useAuth();
  const insets = useSafeAreaInsets();

  const [badges, setBadges] = useState([]);
  const [upgradeModalVisible, setUpgradeModalVisible] = useState(false);
  const [newMatricNumber, setNewMatricNumber] = useState('');
  const [upgrading, setUpgrading] = useState(false);

  const fetchBadges = useCallback(async () => {
    try {
      const res = await api.get('/gamification/badges/');
      setBadges(res.data);
    } catch (e) {}
  }, []);

  useEffect(() => {
    const loadProfileTab = () => {
      fetchBadges();
      refreshProfile();
    };
    loadProfileTab();
    const unsubscribe = navigation?.addListener('focus', loadProfileTab);
    return unsubscribe;
  }, [navigation, fetchBadges, refreshProfile]);

  const handleUpgrade = async () => {
    if (!newMatricNumber.trim()) {
      Alert.alert('Required', 'Please enter your official matriculation number.');
      return;
    }

    try {
      setUpgrading(true);
      const res = await upgradeMatric(newMatricNumber.trim());
      setUpgradeModalVisible(false);
      setNewMatricNumber('');
      Alert.alert(
        'Matriculation Upgraded',
        `${res.message}\n\n+50 XP Milestone added to your profile! Module 4 is now unlocked on your Roadmap.`
      );
      await refreshProfile();
      fetchBadges();
    } catch (err) {
      const msg = err.response?.data?.matric_number?.[0] || 'Upgrade failed. Please check the matric number.';
      Alert.alert('Error', msg);
    } finally {
      setUpgrading(false);
    }
  };

  const isTempId = studentProfile?.id_type === 'TEMP_ID';

  return (
    <View style={[styles.container, { backgroundColor: theme.surface }]}>
      {/* Top Header */}
      <View style={[styles.topBar, { backgroundColor: theme.card, borderBottomColor: theme.cardBorder, paddingTop: Math.max(insets.top, 12) + 8 }]}>
        <Text style={[styles.screenTitle, { color: theme.textPrimary }]}>Student Profile</Text>
        <Pressable onPress={logout} style={styles.logoutBtn}>
          <Ionicons name="log-out-outline" size={20} color={theme.error} />
          <Text style={[styles.logoutText, { color: theme.error }]}>Sign Out</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Profile Card */}
        <View style={[styles.profileCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <View style={[styles.avatarCircle, { backgroundColor: theme.primaryContainer }]}>
            <Text style={styles.avatarText}>
              {studentProfile?.full_name?.charAt(0) || 'S'}
            </Text>
          </View>

          <Text style={[styles.name, { color: theme.textPrimary }]}>
            {studentProfile?.full_name}
          </Text>

          <View style={styles.idRow}>
            <View
              style={[
                styles.idBadge,
                {
                  backgroundColor: isTempId
                    ? (isDark ? '#78350F' : '#FEF3C7')
                    : (isDark ? '#064E3B' : '#DCFCE7'),
                },
              ]}
            >
              <Ionicons
                name={isTempId ? 'time-outline' : 'shield-checkmark'}
                size={11}
                color={
                  isTempId
                    ? (isDark ? '#FDE68A' : '#904D00')
                    : (isDark ? '#6EE7B7' : '#15803D')
                }
              />
              <Text
                style={[
                  styles.idBadgeText,
                  {
                    color: isTempId
                      ? (isDark ? '#FDE68A' : '#904D00')
                      : (isDark ? '#6EE7B7' : '#15803D'),
                  },
                ]}
              >
                {isTempId ? 'TEMPORARY ID' : 'OFFICIAL MATRIC'}
              </Text>
            </View>
            <Text style={[styles.identifierText, { color: theme.textPrimary }]}>
              {studentProfile?.identifier}
            </Text>
          </View>

          <View style={[styles.infoGrid, { borderTopColor: theme.cardBorder }]}>
            <View style={styles.infoCol}>
              <Text style={[styles.infoLabel, { color: theme.textMuted }]}>Department</Text>
              <Text style={[styles.infoVal, { color: theme.textPrimary }]}>{studentProfile?.department}</Text>
            </View>
            <View style={styles.infoCol}>
              <Text style={[styles.infoLabel, { color: theme.textMuted }]}>Academic Level</Text>
              <Text style={[styles.infoVal, { color: theme.textPrimary }]}>{studentProfile?.level}</Text>
            </View>
          </View>

          <View style={[styles.statsRow, { borderTopColor: theme.cardBorder }]}>
            <View style={[styles.statPill, { backgroundColor: isDark ? '#064E3B' : '#E6F4EA' }]}>
              <Ionicons name="sparkles" size={14} color={isDark ? '#6EE7B7' : '#00503A'} />
              <Text style={[styles.statPillText, { color: isDark ? '#6EE7B7' : '#00503A' }]}>
                {studentProfile?.total_xp || 0} Total XP
              </Text>
            </View>
            <View style={[styles.statPill, { backgroundColor: isDark ? '#78350F' : '#FEF3C7' }]}>
              <Ionicons name="flame" size={14} color={isDark ? '#FDE68A' : '#B45309'} />
              <Text style={[styles.statPillText, { color: isDark ? '#FDE68A' : '#B45309' }]}>
                {studentProfile?.current_streak || 1} Day Streak
              </Text>
            </View>
          </View>
        </View>

        {/* Matric Upgrade Action (if on Temp ID) */}
        {isTempId ? (
          <View style={[styles.matricCard, { backgroundColor: isDark ? '#171F33' : '#FEF3C740', borderColor: theme.secondary }]}>
            <View style={styles.matricCardHeader}>
              <Ionicons name="school-outline" size={22} color={theme.secondary} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.matricCardTitle, { color: theme.secondary }]}>
                  Link Official Matric Number
                </Text>
                <Text style={[styles.matricCardSub, { color: theme.textSecondary }]}>
                  Link your school matriculation number to unlock Module 4 and certification.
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
        ) : (
          <View style={[styles.verifiedCard, { backgroundColor: isDark ? '#006A4E20' : '#DCFCE740', borderColor: theme.primaryContainer }]}>
            <Ionicons name="shield-checkmark" size={18} color={theme.primary} />
            <Text style={[styles.verifiedText, { color: theme.primary }]}>
              Verified Matriculation Student
            </Text>
          </View>
        )}

        {/* Theme Settings Toggle */}
        <View style={[styles.settingsCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <Text style={[styles.sectionHeading, { color: theme.textPrimary }]}>
            Appearance
          </Text>
          <Text style={[styles.sectionSub, { color: theme.textMuted }]}>
            Select your preferred interface theme
          </Text>

          <View style={styles.themeToggleRow}>
            <Pressable
              onPress={() => setThemeMode('light')}
              style={[
                styles.themeBtn,
                { borderColor: theme.cardBorder, backgroundColor: theme.surface },
                themeMode === 'light' && { borderColor: theme.primary, backgroundColor: isDark ? '#064E3B' : '#E6F4EA' }
              ]}
            >
              <Ionicons name="sunny-outline" size={17} color={themeMode === 'light' ? theme.primary : theme.textSecondary} />
              <Text style={[styles.themeBtnText, { color: themeMode === 'light' ? theme.primary : theme.textSecondary }]}>
                Light
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setThemeMode('dark')}
              style={[
                styles.themeBtn,
                { borderColor: theme.cardBorder, backgroundColor: theme.surface },
                themeMode === 'dark' && { borderColor: theme.primary, backgroundColor: isDark ? '#064E3B' : '#E6F4EA' }
              ]}
            >
              <Ionicons name="moon-outline" size={17} color={themeMode === 'dark' ? theme.primary : theme.textSecondary} />
              <Text style={[styles.themeBtnText, { color: themeMode === 'dark' ? theme.primary : theme.textSecondary }]}>
                Dark
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setThemeMode('system')}
              style={[
                styles.themeBtn,
                { borderColor: theme.cardBorder, backgroundColor: theme.surface },
                themeMode === 'system' && { borderColor: theme.primary, backgroundColor: isDark ? '#064E3B' : '#E6F4EA' }
              ]}
            >
              <Ionicons name="phone-portrait-outline" size={17} color={themeMode === 'system' ? theme.primary : theme.textSecondary} />
              <Text style={[styles.themeBtnText, { color: themeMode === 'system' ? theme.primary : theme.textSecondary }]}>
                Auto
              </Text>
            </Pressable>
          </View>
        </View>

        {/* Milestone Badges Collection */}
        <View style={[styles.settingsCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          <View style={styles.badgeHeaderRow}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.sectionHeading, { color: theme.textPrimary }]}>
                Milestone Badges
              </Text>
              <Text style={[styles.sectionSub, { color: theme.textSecondary, marginBottom: 0 }]}>
                Earned through handbook mastery
              </Text>
            </View>
            <View style={[styles.badgeCountPill, { backgroundColor: isDark ? '#064E3B' : '#E6F4EA' }]}>
              <Text style={[styles.badgeCountText, { color: isDark ? '#6EE7B7' : '#00503A' }]}>
                {badges.filter(b => b.is_earned).length} / {badges.length}
              </Text>
            </View>
          </View>

          <View style={styles.badgeGrid}>
            {badges.map((b) => (
              <View
                key={b.id}
                style={[
                  styles.badgeTile,
                  {
                    backgroundColor: b.is_earned
                      ? (isDark ? '#1E293B' : '#FFFBEB')
                      : (isDark ? '#11192C' : '#F8FAFC'),
                    borderColor: b.is_earned ? theme.secondary : theme.cardBorder,
                  },
                ]}
              >
                <View style={styles.badgeTileTop}>
                  <View
                    style={[
                      styles.badgeIconBox,
                      {
                        backgroundColor: b.is_earned
                          ? '#D97706'
                          : (isDark ? '#25324B' : '#E2E8F0'),
                      },
                    ]}
                  >
                    <Ionicons
                      name={b.is_earned ? 'ribbon' : 'lock-closed-outline'}
                      size={20}
                      color={b.is_earned ? '#FFFFFF' : (isDark ? '#CBD5E1' : '#64748B')}
                    />
                  </View>
                  <View
                    style={[
                      styles.badgeStatusPill,
                      {
                        backgroundColor: b.is_earned
                          ? (isDark ? '#064E3B' : '#DCFCE7')
                          : (isDark ? '#1E293B' : '#E2E8F0'),
                      },
                    ]}
                  >
                    <Ionicons
                      name={b.is_earned ? 'checkmark-circle' : 'ellipse-outline'}
                      size={10}
                      color={b.is_earned ? (isDark ? '#6EE7B7' : '#15803D') : theme.textMuted}
                    />
                    <Text
                      style={[
                        styles.badgeStatusText,
                        { color: b.is_earned ? (isDark ? '#6EE7B7' : '#15803D') : theme.textMuted },
                      ]}
                    >
                      {b.is_earned ? 'EARNED' : 'LOCKED'}
                    </Text>
                  </View>
                </View>

                <Text
                  style={[
                    styles.badgeName,
                    { color: b.is_earned ? theme.textPrimary : theme.textSecondary },
                  ]}
                >
                  {b.name}
                </Text>
                <Text
                  style={[
                    styles.badgeXp,
                    { color: b.is_earned ? theme.secondary : theme.textMuted },
                  ]}
                >
                  +{b.xp_value} XP
                </Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

      {/* Upgrade Modal */}
      <Modal visible={upgradeModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
            <Text style={[styles.modalTitle, { color: theme.textPrimary }]}>
              Enter Official Matriculation Number
            </Text>
            <Text style={[styles.modalDesc, { color: theme.textSecondary }]}>
              Enter your assigned Northwest University registration number to permanently verify your account and unlock Module 4.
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

            <TactileButton
              title={upgrading ? 'Upgrading...' : 'Confirm Upgrade'}
              icon={<Ionicons name="school-outline" size={17} color="#FFFFFF" />}
              onPress={handleUpgrade}
              disabled={upgrading}
              style={{ marginTop: 10 }}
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
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  screenTitle: {
    fontSize: 18,
    fontWeight: '900',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  logoutText: {
    fontSize: 12,
    fontWeight: '700',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
    gap: 14,
  },
  profileCard: {
    padding: 20,
    borderRadius: 20,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  avatarCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '900',
  },
  name: {
    fontSize: 17,
    fontWeight: '900',
    marginBottom: 6,
  },
  idRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
  },
  idBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 7,
  },
  idBadgeText: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  identifierText: {
    fontSize: 12,
    fontWeight: '700',
    fontFamily: 'monospace',
  },
  infoGrid: {
    flexDirection: 'row',
    width: '100%',
    paddingTop: 14,
    borderTopWidth: 1,
  },
  statsRow: {
    flexDirection: 'row',
    width: '100%',
    gap: 10,
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
  },
  statPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: 10,
  },
  statPillText: {
    fontSize: 12,
    fontWeight: '800',
  },
  infoCol: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 10,
    fontWeight: '700',
  },
  infoVal: {
    fontSize: 12,
    fontWeight: '800',
    marginTop: 2,
  },
  matricCard: {
    padding: 16,
    borderRadius: 18,
    borderWidth: 1.5,
  },
  matricCardHeader: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
    marginBottom: 6,
  },
  matricCardTitle: {
    fontSize: 13,
    fontWeight: '800',
  },
  matricCardSub: {
    fontSize: 11,
    lineHeight: 15,
    marginTop: 2,
  },
  verifiedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  verifiedText: {
    fontSize: 11,
    fontWeight: '800',
  },
  settingsCard: {
    padding: 16,
    borderRadius: 18,
    borderWidth: 1.5,
  },
  sectionHeading: {
    fontSize: 14,
    fontWeight: '800',
  },
  sectionSub: {
    fontSize: 11,
    marginTop: 2,
    marginBottom: 12,
  },
  themeToggleRow: {
    flexDirection: 'row',
    gap: 8,
  },
  themeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1.5,
    gap: 6,
  },
  themeBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },
  badgeHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  badgeCountPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  badgeCountText: {
    fontSize: 12,
    fontWeight: '800',
  },
  badgeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  badgeTile: {
    width: '48%',
    padding: 13,
    borderRadius: 15,
    borderWidth: 1.5,
  },
  badgeTileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  badgeIconBox: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  badgeStatusText: {
    fontSize: 8.5,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  badgeName: {
    fontSize: 12,
    fontWeight: '800',
    lineHeight: 16,
  },
  badgeXp: {
    fontSize: 11,
    fontWeight: '800',
    marginTop: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: '#00000080',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    borderRadius: 22,
    padding: 22,
    borderWidth: 1.5,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 4,
    textAlign: 'center',
  },
  modalDesc: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 16,
    marginBottom: 14,
  },
  modalInput: {
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 8,
  },
});

