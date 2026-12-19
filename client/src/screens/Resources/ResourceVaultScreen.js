import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput,
  Pressable, ActivityIndicator, Alert, Linking
} from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { useAuth } from '../../api/AuthContext';
import api from '../../api/client';
import { TactileButton } from '../../components/TactileButton';
import { Ionicons } from '@expo/vector-icons';

export const ResourceVaultScreen = () => {
  const { theme, isDark } = useTheme();
  const { refreshProfile } = useAuth();

  const [selectedDept, setSelectedDept] = useState('SEN');
  const [selectedLevel, setSelectedLevel] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('past_questions'); // 'past_questions' | 'curricula'

  const [pastQuestions, setPastQuestions] = useState([]);
  const [curricula, setCurricula] = useState([]);
  const [loading, setLoading] = useState(false);

  const departments = [
    { code: 'SEN', label: 'Software Eng', icon: 'code-slash' },
    { code: 'CSC', label: 'Computer Sci', icon: 'terminal' },
    { code: 'CYB', label: 'Cybersecurity', icon: 'shield-checkmark' },
    { code: 'ICT', label: 'ICT', icon: 'hardware-chip' },
  ];

  const levels = ['All', '100L', '200L', '300L', '400L'];

  const fetchResources = useCallback(async () => {
    try {
      setLoading(true);
      if (activeTab === 'past_questions') {
        let url = `/resources/past-questions/?dept=${selectedDept}`;
        if (selectedLevel !== 'All') {
          url += `&level=${selectedLevel}`;
        }
        if (searchQuery.trim()) {
          url += `&q=${encodeURIComponent(searchQuery.trim())}`;
        }
        const res = await api.get(url);
        setPastQuestions(res.data);
      } else {
        const res = await api.get(`/resources/curricula/?dept=${selectedDept}`);
        setCurricula(res.data);
      }
    } catch (e) {
    } finally {
      setLoading(false);
    }
  }, [activeTab, selectedDept, selectedLevel, searchQuery]);

  useEffect(() => {
    fetchResources();
  }, [fetchResources]);

  const handleDownloadPq = async (pq) => {
    try {
      const res = await api.get(`/resources/past-questions/${pq.id}/download/?mode=meta`);
      const targetUrl = res.data?.file_url || pq.file_url;
      await refreshProfile();
      Alert.alert(
        'Vault Download Ready 📥',
        `${pq.course_code} (${pq.session}) logged.\n\n+${res.data?.xp_awarded || 15} Vault XP added to your profile.`,
        [
          {
            text: 'Open Document',
            onPress: () => {
              if (targetUrl) {
                Linking.openURL(targetUrl).catch(() => {
                  Alert.alert('Open Failed', 'Unable to open document on this device.');
                });
              }
            }
          },
          { text: 'OK' }
        ]
      );
      fetchResources();
    } catch (err) {
      const msg = err.response?.data?.detail || 'Unable to retrieve this past question. Please check your connection.';
      Alert.alert('Download Failed', msg);
    }
  };

  const handleOpenCurriculum = (curr) => {
    if (curr.file_url) {
      Linking.openURL(curr.file_url).catch(() => {
        Alert.alert('Notice', `Official Curriculum Document: ${curr.title}`);
      });
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.surface }]}>
      {/* Top Header */}
      <View style={[styles.topBar, { backgroundColor: theme.card, borderBottomColor: theme.cardBorder }]}>
        <View>
          <Text style={[styles.screenTitle, { color: theme.textPrimary }]}>Resource Vault</Text>
          <Text style={[styles.screenSub, { color: theme.textMuted }]}>
            Faculty of Computing
          </Text>
        </View>

        <View style={[styles.vaultXpBadge, { backgroundColor: isDark ? '#432100' : '#FEF3C7' }]}>
          <Text style={styles.flameEmoji}>🔥</Text>
          <Text style={[styles.vaultXpText, { color: isDark ? '#FFB77D' : '#92400E' }]}>
            +15 XP
          </Text>
        </View>
      </View>

      {/* Mode Switch: Past Questions vs Curricula */}
      <View style={styles.tabToggleRow}>
        <Pressable
          onPress={() => setActiveTab('past_questions')}
          style={[
            styles.tabToggleBtn,
            activeTab === 'past_questions' && [styles.tabToggleActive, { backgroundColor: theme.primaryContainer }]
          ]}
        >
          <Ionicons
            name="document-text-outline"
            size={14}
            color={activeTab === 'past_questions' ? '#FFFFFF' : theme.textMuted}
          />
          <Text style={[styles.tabToggleText, { color: activeTab === 'past_questions' ? '#FFFFFF' : theme.textMuted }]}>
            Past Questions
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setActiveTab('curricula')}
          style={[
            styles.tabToggleBtn,
            activeTab === 'curricula' && [styles.tabToggleActive, { backgroundColor: theme.primaryContainer }]
          ]}
        >
          <Ionicons
            name="library"
            size={14}
            color={activeTab === 'curricula' ? '#FFFFFF' : theme.textMuted}
          />
          <Text style={[styles.tabToggleText, { color: activeTab === 'curricula' ? '#FFFFFF' : theme.textMuted }]}>
            Course Curricula
          </Text>
        </Pressable>
      </View>

      {/* Search Bar */}
      <View style={[styles.searchBox, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
        <Ionicons name="search" size={18} color={theme.primary} />
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search course code (SEN 201, CYB 104)..."
          placeholderTextColor={theme.textMuted}
          style={[styles.searchInput, { color: theme.textPrimary }]}
        />
        {searchQuery.length > 0 && (
          <Pressable onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={16} color={theme.textMuted} />
          </Pressable>
        )}
      </View>

      {/* Department Tabs */}
      <View style={styles.deptScroller}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.deptScrollContent}>
          {departments.map((d) => (
            <Pressable
              key={d.code}
              onPress={() => setSelectedDept(d.code)}
              style={[
                styles.deptChip,
                { backgroundColor: theme.card, borderColor: theme.cardBorder },
                selectedDept === d.code && {
                  backgroundColor: theme.primaryContainer,
                  borderColor: theme.primaryContainer,
                }
              ]}
            >
              <Ionicons
                name={d.icon}
                size={14}
                color={selectedDept === d.code ? '#FFFFFF' : theme.textSecondary}
              />
              <Text
                style={[
                  styles.deptChipText,
                  { color: selectedDept === d.code ? '#FFFFFF' : theme.textSecondary },
                  selectedDept === d.code && { fontWeight: '800' }
                ]}
              >
                {d.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {/* Level Filter Chips (Only for Past Questions) */}
      {activeTab === 'past_questions' && (
        <View style={styles.levelRow}>
          {levels.map((lvl) => (
            <Pressable
              key={lvl}
              onPress={() => setSelectedLevel(lvl)}
              style={[
                styles.lvlChip,
                { backgroundColor: theme.card, borderColor: theme.cardBorder },
                selectedLevel === lvl && {
                  backgroundColor: isDark ? '#006A4E30' : '#E2E7FF',
                  borderColor: theme.primaryContainer,
                }
              ]}
            >
              <Text
                style={[
                  styles.lvlChipText,
                  { color: selectedLevel === lvl ? theme.primary : theme.textMuted },
                  selectedLevel === lvl && { fontWeight: '800' }
                ]}
              >
                {lvl}
              </Text>
            </Pressable>
          ))}
        </View>
      )}

      {/* Content List */}
      <ScrollView contentContainerStyle={styles.scrollList} showsVerticalScrollIndicator={false}>
        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="small" color={theme.primary} />
          </View>
        ) : activeTab === 'past_questions' ? (
          pastQuestions.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons name="folder-open-outline" size={36} color={theme.textMuted} />
              <Text style={[styles.emptyText, { color: theme.textMuted }]}>
                No past questions found matching this filter.
              </Text>
            </View>
          ) : (
            pastQuestions.map((pq) => (
              <View
                key={pq.id}
                style={[styles.pqCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}
              >
                <View style={styles.pqTopRow}>
                  <View style={[styles.coursePill, { backgroundColor: isDark ? '#006A4E20' : '#E2E7FF' }]}>
                    <Text style={[styles.courseCodeText, { color: theme.primary }]}>
                      {pq.course_code}
                    </Text>
                  </View>
                  <Text style={[styles.sessionText, { color: theme.textMuted }]}>
                    {pq.session} • {pq.semester}
                  </Text>
                  <View style={styles.dlBadge}>
                    <Ionicons name="download-outline" size={11} color={theme.textMuted} />
                    <Text style={[styles.dlCountText, { color: theme.textMuted }]}>
                      {pq.download_count}
                    </Text>
                  </View>
                </View>

                <Text style={[styles.pqTitle, { color: theme.textPrimary }]}>
                  {pq.course_title}
                </Text>
                <Text style={[styles.examTypeText, { color: theme.secondary }]}>
                  {pq.exam_type}
                </Text>

                <TactileButton
                  title="Download Exam Paper (+15 XP) 📥"
                  onPress={() => handleDownloadPq(pq)}
                  style={{ marginTop: 10 }}
                />
              </View>
            ))
          )
        ) : (
          curricula.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={[styles.emptyText, { color: theme.textMuted }]}>
                No official curricula registered for this department.
              </Text>
            </View>
          ) : (
            curricula.map((cur) => (
              <View
                key={cur.id}
                style={[styles.pqCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}
              >
                <View style={styles.pqTopRow}>
                  <View style={[styles.coursePill, { backgroundColor: '#DCFCE7' }]}>
                    <Text style={{ color: '#15803D', fontWeight: '800', fontSize: 10 }}>
                      OFFICIAL CURRICULUM
                    </Text>
                  </View>
                  <Text style={[styles.sessionText, { color: theme.textMuted }]}>
                    {cur.department_name}
                  </Text>
                </View>

                <Text style={[styles.pqTitle, { color: theme.textPrimary, marginVertical: 6 }]}>
                  {cur.title}
                </Text>

                <TactileButton
                  title="Open Official Syllabus 📖"
                  variant="secondary"
                  onPress={() => handleOpenCurriculum(cur)}
                  style={{ marginTop: 8 }}
                />
              </View>
            ))
          )
        )}
      </ScrollView>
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
    paddingTop: 45,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  screenTitle: {
    fontSize: 18,
    fontWeight: '900',
  },
  screenSub: {
    fontSize: 10,
    fontWeight: '600',
  },
  vaultXpBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    gap: 4,
  },
  flameEmoji: {
    fontSize: 12,
  },
  vaultXpText: {
    fontSize: 11,
    fontWeight: '800',
  },
  tabToggleRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 8,
  },
  tabToggleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 10,
    gap: 6,
  },
  tabToggleActive: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  tabToggleText: {
    fontSize: 11,
    fontWeight: '700',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginVertical: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1.5,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
  },
  deptScroller: {
    marginVertical: 6,
  },
  deptScrollContent: {
    paddingHorizontal: 16,
    gap: 8,
  },
  deptChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1.5,
    gap: 6,
  },
  deptChipText: {
    fontSize: 11,
    fontWeight: '700',
  },
  levelRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 8,
    marginBottom: 6,
  },
  lvlChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  lvlChipText: {
    fontSize: 11,
    fontWeight: '600',
  },
  scrollList: {
    padding: 16,
    paddingBottom: 40,
  },
  loadingBox: {
    padding: 40,
    alignItems: 'center',
  },
  emptyBox: {
    padding: 40,
    alignItems: 'center',
    gap: 10,
  },
  emptyText: {
    fontSize: 12,
    textAlign: 'center',
  },
  pqCard: {
    padding: 14,
    borderRadius: 16,
    borderWidth: 1.5,
    marginBottom: 12,
  },
  pqTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  coursePill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  courseCodeText: {
    fontSize: 11,
    fontWeight: '900',
  },
  sessionText: {
    fontSize: 10,
    flex: 1,
  },
  dlBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  dlCountText: {
    fontSize: 10,
    fontWeight: '700',
  },
  pqTitle: {
    fontSize: 13,
    fontWeight: '800',
    lineHeight: 18,
  },
  examTypeText: {
    fontSize: 11,
    fontWeight: '700',
    marginTop: 2,
  },
});

