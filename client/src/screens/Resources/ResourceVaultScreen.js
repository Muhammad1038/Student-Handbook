import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput,
  Pressable, ActivityIndicator, Alert, Modal, Platform
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { useTheme } from '../../theme/ThemeContext';
import { useAuth } from '../../api/AuthContext';
import api, { DEFAULT_API_URL, TOKEN_KEY } from '../../api/client';
import { TactileButton } from '../../components/TactileButton';
import { Ionicons } from '@expo/vector-icons';

export const ResourceVaultScreen = ({ navigation }) => {
  const { theme, isDark } = useTheme();
  const { studentProfile, refreshProfile } = useAuth();
  const isTempId = studentProfile?.id_type === 'TEMP_ID';

  const [selectedDept, setSelectedDept] = useState('SEN');
  const [selectedLevel, setSelectedLevel] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('past_questions'); // 'past_questions' | 'curricula'

  const [pastQuestions, setPastQuestions] = useState([]);
  const [curricula, setCurricula] = useState([]);
  const [loading, setLoading] = useState(false);

  // In-App Document Viewer Modal state
  const [viewerVisible, setViewerVisible] = useState(false);
  const [viewerLoading, setViewerLoading] = useState(false);
  const [viewerDoc, setViewerDoc] = useState(null);
  const [downloadingInViewer, setDownloadingInViewer] = useState(false);

  const departments = [
    { code: 'SEN', label: 'Software Eng', icon: 'code-slash' },
    { code: 'CSC', label: 'Computer Sci', icon: 'terminal' },
    { code: 'CYB', label: 'Cybersecurity', icon: 'shield-checkmark' },
    { code: 'ICT', label: 'ICT', icon: 'hardware-chip' },
  ];

  const levels = ['All', '100L', '200L', '300L', '400L'];

  const fetchResources = useCallback(async () => {
    if (isTempId) return;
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
        // Backend automatically scopes curricula to the logged-in student's department
        const res = await api.get('/resources/curricula/');
        setCurricula(res.data);
      }
    } catch (e) {
    } finally {
      setLoading(false);
    }
  }, [activeTab, selectedDept, selectedLevel, searchQuery]);

  useEffect(() => {
    if (!isTempId) {
      fetchResources();
    }
  }, [fetchResources, isTempId]);

  const handleOpenPqInApp = async (pq) => {
    setViewerVisible(true);
    setViewerLoading(true);
    setViewerDoc({
      kind: 'pq',
      id: pq.id,
      title: `${pq.course_code} — ${pq.course_title}`,
      subtitle: `${pq.department_code} • ${pq.session} • ${pq.semester}`,
      blocks: [],
    });
    try {
      const res = await api.get(`/resources/past-questions/${pq.id}/preview/`);
      setViewerDoc({
        kind: 'pq',
        ...res.data,
        title: `${res.data.course_code} — ${res.data.course_title}`,
        subtitle: `${res.data.department_code} • ${res.data.level} • ${res.data.session}`,
      });
    } catch (err) {
      Alert.alert('Preview Error', err.response?.data?.detail || 'Unable to load past question preview.');
      setViewerVisible(false);
    } finally {
      setViewerLoading(false);
    }
  };

  const handleOpenCurriculumInApp = async (curr) => {
    setViewerVisible(true);
    setViewerLoading(true);
    setViewerDoc({
      kind: 'curriculum',
      id: curr.id,
      title: curr.title,
      subtitle: `${curr.department_name} (${curr.department_code})`,
      blocks: [],
    });
    try {
      const res = await api.get(`/resources/curricula/${curr.id}/preview/`);
      setViewerDoc({
        kind: 'curriculum',
        ...res.data,
        subtitle: `${res.data.department_name} (${res.data.department_code})`,
      });
    } catch (err) {
      Alert.alert('Access Notice', err.response?.data?.detail || 'Unable to open curriculum.');
      setViewerVisible(false);
    } finally {
      setViewerLoading(false);
    }
  };

  const handleDownloadFromViewer = async () => {
    if (!viewerDoc?.id) return;
    const isPq = viewerDoc.kind === 'pq';
    const endpointPath = isPq
      ? `/resources/past-questions/${viewerDoc.id}/download/`
      : `/resources/curricula/${viewerDoc.id}/download/`;
    const fallbackName = isPq
      ? `${(viewerDoc.course_code || 'ExamPaper').replace(/\s+/g, '_')}.docx`
      : `${viewerDoc.department_code || 'Dept'}_Curriculum.docx`;
    const filename = (viewerDoc.filename || fallbackName).replace(/[^a-zA-Z0-9._-]/g, '_');

    try {
      setDownloadingInViewer(true);

      if (Platform.OS === 'web') {
        const res = await api.get(endpointPath, { responseType: 'blob' });
        const blobUrl = window.URL.createObjectURL(new Blob([res.data]));
        const link = document.createElement('a');
        link.href = blobUrl;
        link.setAttribute('download', filename);
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(blobUrl);
      } else {
        const token = await AsyncStorage.getItem(TOKEN_KEY);
        const fullUrl = `${DEFAULT_API_URL}${endpointPath}`;
        const localUri = `${FileSystem.documentDirectory}${filename}`;
        const result = await FileSystem.downloadAsync(fullUrl, localUri, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });

        if (result.status !== 200) {
          throw new Error(`Download returned status ${result.status}`);
        }

        const canShare = await Sharing.isAvailableAsync();
        if (canShare) {
          await Sharing.shareAsync(result.uri, {
            dialogTitle: `Save or Open ${filename}`,
          });
        } else {
          Alert.alert('Saved In-App', `Saved to ${result.uri}`);
        }
      }

      if (isPq) {
        await refreshProfile();
        fetchResources();
        Alert.alert('Downloaded (+15 XP)', `${viewerDoc.course_code} saved and +15 Vault XP added!`);
      }
    } catch (err) {
      Alert.alert('Download Failed', err.response?.data?.detail || err.message || 'Unable to download document.');
    } finally {
      setDownloadingInViewer(false);
    }
  };

  if (isTempId) {
    return (
      <View style={[styles.container, { backgroundColor: theme.surface }]}>
        <View style={[styles.topBar, { backgroundColor: theme.card, borderBottomColor: theme.cardBorder }]}>
          <View>
            <Text style={[styles.screenTitle, { color: theme.textPrimary }]}>Resource Vault</Text>
            <Text style={[styles.screenSub, { color: theme.textMuted }]}>
              Faculty of Computing
            </Text>
          </View>
        </View>

        <View style={styles.lockedWrap}>
          <View style={[styles.lockedCard, { backgroundColor: theme.card, borderColor: theme.secondary }]}>
            <View style={[styles.lockedIconCircle, { backgroundColor: isDark ? '#432100' : '#FEF3C7' }]}>
              <Ionicons name="lock-closed" size={32} color={theme.secondary} />
            </View>
            <Text style={[styles.lockedTitle, { color: theme.textPrimary }]}>
              Official Matric Number Required
            </Text>
            <Text style={[styles.lockedDesc, { color: theme.textSecondary }]}>
              Past Questions, Course Descriptions, and Department Curricula are restricted to verified matriculated students. Link your school registration number to unlock full access.
            </Text>
            <TactileButton
              title="Link Matric Number (+50 XP)"
              variant="secondary"
              onPress={() => navigation.navigate('ProfileTab')}
              style={{ marginTop: 16, width: '100%' }}
            />
          </View>
        </View>
      </View>
    );
  }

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

      {/* Search Bar (Past Questions only) */}
      {activeTab === 'past_questions' && (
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
      )}

      {/* Department Tabs (All 4 depts open for Past Questions; Curricula scoped to student's dept) */}
      {activeTab === 'past_questions' ? (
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
      ) : (
        <View style={[styles.deptScopeBanner, { backgroundColor: isDark ? '#003829' : '#E6F4EA', borderColor: theme.primaryContainer }]}>
          <Ionicons name="school-outline" size={16} color={theme.primary} />
          <Text style={[styles.deptScopeText, { color: theme.primary }]}>
            Your Department: {studentProfile?.department || 'Faculty of Computing'}
          </Text>
        </View>
      )}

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
                  title="View Exam Paper In-App 📄"
                  onPress={() => handleOpenPqInApp(pq)}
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
                  title="View Curriculum In-App 📖"
                  variant="secondary"
                  onPress={() => handleOpenCurriculumInApp(cur)}
                  style={{ marginTop: 8 }}
                />
              </View>
            ))
          )
        )}
      </ScrollView>

      {/* In-App Document Viewer Modal (Past Questions & Curricula) */}
      <Modal
        visible={viewerVisible}
        animationType="slide"
        onRequestClose={() => setViewerVisible(false)}
      >
        <View style={[styles.viewerContainer, { backgroundColor: theme.surface }]}>
          <View style={[styles.viewerTopBar, { backgroundColor: theme.card, borderBottomColor: theme.cardBorder }]}>
            <Pressable onPress={() => setViewerVisible(false)} style={styles.viewerCloseBtn}>
              <Ionicons name="arrow-back" size={22} color={theme.textPrimary} />
            </Pressable>
            <View style={{ flex: 1 }}>
              <Text style={[styles.viewerTitle, { color: theme.textPrimary }]} numberOfLines={1}>
                {viewerDoc?.title || 'Document Viewer'}
              </Text>
              <Text style={[styles.viewerSub, { color: theme.textMuted }]} numberOfLines={1}>
                {viewerDoc?.subtitle || ''}
              </Text>
            </View>
          </View>

          {viewerLoading ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="large" color={theme.primary} />
              <Text style={[styles.emptyText, { color: theme.textMuted, marginTop: 10 }]}>
                Loading document inside app...
              </Text>
            </View>
          ) : (
            <ScrollView contentContainerStyle={styles.viewerBody} showsVerticalScrollIndicator={false}>
              {viewerDoc?.blocks?.length > 0 ? (
                viewerDoc.blocks.map((blk, idx) => (
                  <Text
                    key={idx}
                    style={[
                      blk.type === 'heading'
                        ? [styles.docHeading, { color: theme.primary }]
                        : blk.type === 'table_row'
                        ? [styles.docTableRow, { color: theme.textSecondary, backgroundColor: theme.card, borderColor: theme.cardBorder }]
                        : [styles.docParagraph, { color: theme.textPrimary }]
                    ]}
                  >
                    {blk.text}
                  </Text>
                ))
              ) : (
                <View style={styles.emptyBox}>
                  <Ionicons name="document-text-outline" size={40} color={theme.textMuted} />
                  <Text style={[styles.emptyText, { color: theme.textMuted }]}>
                    Preview unavailable for this file format. Use the Download button below to open it directly.
                  </Text>
                </View>
              )}

              {viewerDoc?.truncated && (
                <Text style={[styles.truncatedNote, { color: theme.textMuted }]}>
                  Showing preview excerpt. Download the full document below for complete formatting.
                </Text>
              )}
            </ScrollView>
          )}

          {/* Download Action Inside the Viewed Page */}
          <View style={[styles.viewerFooter, { backgroundColor: theme.card, borderTopColor: theme.cardBorder }]}>
            <TactileButton
              title={
                downloadingInViewer
                  ? 'Downloading...'
                  : viewerDoc?.kind === 'pq'
                  ? 'Download Paper (+15 XP) 📥'
                  : 'Download Official Curriculum 📥'
              }
              variant={viewerDoc?.kind === 'pq' ? 'primary' : 'secondary'}
              onPress={handleDownloadFromViewer}
              disabled={downloadingInViewer || viewerLoading}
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
  deptScopeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginTop: 10,
    marginBottom: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  deptScopeText: {
    fontSize: 12,
    fontWeight: '800',
    flex: 1,
  },
  viewerContainer: {
    flex: 1,
  },
  viewerTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 46,
    paddingBottom: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  viewerCloseBtn: {
    padding: 6,
    borderRadius: 8,
  },
  viewerTitle: {
    fontSize: 14,
    fontWeight: '800',
  },
  viewerSub: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  viewerBody: {
    padding: 16,
    paddingBottom: 32,
    gap: 10,
  },
  docHeading: {
    fontSize: 14,
    fontWeight: '900',
    marginTop: 8,
    lineHeight: 20,
  },
  docParagraph: {
    fontSize: 13,
    lineHeight: 20,
  },
  docTableRow: {
    fontSize: 11,
    lineHeight: 16,
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  truncatedNote: {
    fontSize: 11,
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 12,
  },
  viewerFooter: {
    padding: 16,
    paddingBottom: 24,
    borderTopWidth: 1,
  },
  lockedWrap: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  lockedCard: {
    borderRadius: 20,
    borderWidth: 1.5,
    padding: 24,
    alignItems: 'center',
  },
  lockedIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  lockedTitle: {
    fontSize: 17,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 8,
  },
  lockedDesc: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
});

