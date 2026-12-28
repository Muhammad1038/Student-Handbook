import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput,
  Pressable, ActivityIndicator, Alert, Modal, Platform, Keyboard
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { useTheme } from '../../theme/ThemeContext';
import { useAuth } from '../../api/AuthContext';
import api from '../../api/client';
import { downloadFileAuthentically } from '../../utils/fileDownloader';
import { TactileButton } from '../../components/TactileButton';
import { SelectDropdown } from '../../components/SelectDropdown';
import { Ionicons } from '@expo/vector-icons';

const DEPARTMENT_OPTIONS = [
  { label: 'All Departments', value: 'ALL', icon: 'apps-outline', subtitle: 'Entire Faculty of Computing' },
  { label: 'Software Engineering', value: 'SEN', icon: 'code-slash-outline', subtitle: 'Department Code: SEN' },
  { label: 'Computer Science', value: 'CSC', icon: 'terminal-outline', subtitle: 'Department Code: CSC' },
  { label: 'Cybersecurity', value: 'CYB', icon: 'shield-checkmark-outline', subtitle: 'Department Code: CYB' },
  { label: 'ICT', value: 'ICT', icon: 'hardware-chip-outline', subtitle: 'Information & Comm. Technology' },
];

const LEVEL_OPTIONS = [
  { label: 'All Levels', value: 'All', icon: 'layers-outline' },
  { label: '100 Level', value: '100L' },
  { label: '200 Level', value: '200L' },
  { label: '300 Level', value: '300L' },
  { label: '400 Level', value: '400L' },
];

const escapeHtml = (str = '') =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const buildFallbackReaderHtml = (doc, isDark) => {
  if (!doc) return '';
  if (doc.html) return doc.html;

  const bg = isDark ? '#0B1326' : '#EEF2F6';
  const paperBg = isDark ? '#151E32' : '#FFFFFF';
  const border = isDark ? '#26334D' : '#DCE3EC';
  const text = isDark ? '#E2E8F0' : '#111827';
  const muted = isDark ? '#94A3B8' : '#64748B';
  const accent = isDark ? '#34D399' : '#00503A';

  if (doc.file_type === 'pdf' && doc.file_url) {
    const safeUrl = encodeURIComponent(doc.file_url);
    return `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1.0"/></head><body style="margin:0;background:${bg};height:100vh;"><iframe src="https://docs.google.com/gview?embedded=true&url=${safeUrl}" style="width:100%;height:100%;border:none;"></iframe></body></html>`;
  }

  if (Array.isArray(doc.blocks) && doc.blocks.length > 0) {
    const body = doc.blocks
      .map((blk) => {
        const safe = escapeHtml(blk.text || '');
        if (blk.type === 'heading') return `<h3 style="color:${accent};margin:14px 0 6px;">${safe}</h3>`;
        if (blk.type === 'table_row') {
          return `<div style="border:1px solid ${border};padding:7px 9px;border-radius:6px;margin:6px 0;font-size:12.5px;color:${muted};">${safe}</div>`;
        }
        return `<p style="margin:0 0 9px;line-height:1.6;">${safe}</p>`;
      })
      .join('');

    return `<!DOCTYPE html><html><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1.0,maximum-scale=4.0,user-scalable=yes"/></head><body style="margin:0;padding:12px 10px 28px;background:${bg};color:${text};font-family:-apple-system,Roboto,sans-serif;font-size:14.5px;"><article style="max-width:780px;margin:0 auto;background:${paperBg};border:1px solid ${border};border-radius:10px;padding:18px;"><header style="border-bottom:2px solid ${accent};padding-bottom:10px;margin-bottom:14px;"><div style="font-weight:800;color:${accent};font-size:15px;">${escapeHtml(doc.title || '')}</div><div style="font-size:11.5px;color:${muted};">${escapeHtml(doc.subtitle || '')}</div></header>${body}</article></body></html>`;
  }

  return '';
};

export const ResourceVaultScreen = ({ navigation }) => {
  const { theme, isDark } = useTheme();
  const { studentProfile, refreshProfile } = useAuth();
  const insets = useSafeAreaInsets();
  const isTempId = studentProfile?.id_type === 'TEMP_ID';

  const [selectedDept, setSelectedDept] = useState('ALL');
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

  const fetchResources = useCallback(async () => {
    if (isTempId) return;
    try {
      setLoading(true);
      if (activeTab === 'past_questions') {
        const params = [];
        if (selectedDept !== 'ALL') {
          params.push(`dept=${encodeURIComponent(selectedDept)}`);
        }
        if (selectedLevel !== 'All') {
          params.push(`level=${encodeURIComponent(selectedLevel)}`);
        }
        if (searchQuery.trim()) {
          params.push(`q=${encodeURIComponent(searchQuery.trim())}`);
        }
        const queryStr = params.length ? `?${params.join('&')}` : '';
        const res = await api.get(`/resources/past-questions/${queryStr}`);
        setPastQuestions(res.data);
      } else {
        const res = await api.get('/resources/curricula/');
        setCurricula(res.data);
      }
    } catch (e) {
    } finally {
      setLoading(false);
    }
  }, [activeTab, selectedDept, selectedLevel, searchQuery, isTempId]);

  useEffect(() => {
    if (!isTempId) {
      fetchResources();
    }
  }, [fetchResources, isTempId]);

  const formatPqDisplayTitle = (code = '', title = '') => {
    if (!title) return code;
    return title.toUpperCase().startsWith(code.toUpperCase()) ? title : `${code} — ${title}`;
  };

  const handleOpenPqInApp = async (pq) => {
    Keyboard.dismiss();
    setViewerVisible(true);
    setViewerLoading(true);
    setViewerDoc({
      kind: 'pq',
      id: pq.id,
      title: formatPqDisplayTitle(pq.course_code, pq.course_title),
      subtitle: `${pq.department_code} • ${pq.session} • ${pq.semester}`,
      blocks: [],
    });
    try {
      const themeParam = isDark ? 'dark' : 'light';
      const res = await api.get(`/resources/past-questions/${pq.id}/preview/?theme=${themeParam}`);
      setViewerDoc({
        kind: 'pq',
        ...res.data,
        title: formatPqDisplayTitle(res.data.course_code, res.data.course_title),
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
    Keyboard.dismiss();
    setViewerVisible(true);
    setViewerLoading(true);
    setViewerDoc({
      kind: 'curriculum',
      id: curr.id,
      title: curr.title,
      subtitle: `${curr.department_name} (${curr.department_code})`,
      html: '',
    });
    try {
      const themeParam = isDark ? 'dark' : 'light';
      const res = await api.get(`/resources/curricula/${curr.id}/preview/?theme=${themeParam}`);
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
    const filename = viewerDoc.filename || fallbackName;

    try {
      setDownloadingInViewer(true);
      const res = await downloadFileAuthentically({
        endpointPath,
        filename,
        mimeType: viewerDoc.mime_type,
      });

      if (res.cancelled) {
        return;
      }

      if (isPq) {
        await refreshProfile();
        fetchResources();
        Alert.alert(
          'Download Complete (+15 XP)',
          `"${res.filename}" has been saved directly to your ${res.locationLabel} and +15 Vault XP was added!`
        );
      } else {
        Alert.alert(
          'Download Complete',
          `"${res.filename}" has been saved directly to your ${res.locationLabel}.`
        );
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
        <View style={[styles.topBar, { backgroundColor: theme.card, borderBottomColor: theme.cardBorder, paddingTop: Math.max(insets.top, 12) + 8 }]}>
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
              Past Questions, Course Descriptions, and Department Curriculum are restricted to verified matriculated students. Link your school registration number to unlock full access.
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
      {/* Clean Header */}
      <View style={[styles.topBar, { backgroundColor: theme.card, borderBottomColor: theme.cardBorder, paddingTop: Math.max(insets.top, 12) + 8 }]}>
        <View>
          <Text style={[styles.screenTitle, { color: theme.textPrimary }]}>Resource Vault</Text>
          <Text style={[styles.screenSub, { color: theme.textMuted }]}>
            Faculty of Computing • Study Repository
          </Text>
        </View>

        <View style={[styles.vaultXpBadge, { backgroundColor: isDark ? '#432100' : '#FEF3C7' }]}>
          <Ionicons name="flame" size={14} color={isDark ? '#FFB77D' : '#D97706'} />
          <Text style={[styles.vaultXpText, { color: isDark ? '#FFB77D' : '#92400E' }]}>
            +15 XP
          </Text>
        </View>
      </View>

      {/* Segmented Mode Switch */}
      <View style={[styles.segmentedContainer, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
        <Pressable
          onPress={() => setActiveTab('past_questions')}
          style={[
            styles.tabToggleBtn,
            activeTab === 'past_questions' && { backgroundColor: theme.primaryContainer }
          ]}
        >
          <Ionicons
            name="document-text-outline"
            size={15}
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
            activeTab === 'curricula' && { backgroundColor: theme.primaryContainer }
          ]}
        >
          <Ionicons
            name="library-outline"
            size={15}
            color={activeTab === 'curricula' ? '#FFFFFF' : theme.textMuted}
          />
          <Text style={[styles.tabToggleText, { color: activeTab === 'curricula' ? '#FFFFFF' : theme.textMuted }]}>
            My Curriculum
          </Text>
        </Pressable>
      </View>

      {/* Filter Controls Panel */}
      {activeTab === 'past_questions' ? (
        <View style={[styles.filterPanel, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
          {/* Search Input */}
          <View style={[styles.searchBox, { backgroundColor: theme.inputBg, borderColor: theme.inputBorder }]}>
            <Ionicons name="search-outline" size={17} color={theme.textMuted} />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search course code or title (e.g. CYB 208)..."
              placeholderTextColor={theme.textMuted}
              returnKeyType="search"
              style={[styles.searchInput, { color: theme.textPrimary }]}
            />
            {searchQuery.length > 0 && (
              <Pressable onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={17} color={theme.textMuted} />
              </Pressable>
            )}
          </View>

          {/* 2-Column Dropdown Row: Department & Level */}
          <View style={styles.dropdownRow}>
            <SelectDropdown
              label="Department"
              value={selectedDept}
              placeholder="Department"
              options={DEPARTMENT_OPTIONS}
              onSelect={setSelectedDept}
              compact
            />
            <SelectDropdown
              label="Level"
              value={selectedLevel}
              placeholder="Level"
              options={LEVEL_OPTIONS}
              onSelect={setSelectedLevel}
              compact
            />
          </View>

          {/* Result Count Summary */}
          <View style={styles.filterMetaRow}>
            <Text style={[styles.filterMetaText, { color: theme.textMuted }]}>
              Showing {pastQuestions.length} verified exam paper{pastQuestions.length === 1 ? '' : 's'}
            </Text>
            {(selectedDept !== 'ALL' || selectedLevel !== 'All' || searchQuery.length > 0) && (
              <Pressable
                onPress={() => {
                  setSelectedDept('ALL');
                  setSelectedLevel('All');
                  setSearchQuery('');
                }}
              >
                <Text style={[styles.resetLink, { color: theme.primary }]}>Reset filters</Text>
              </Pressable>
            )}
          </View>
        </View>
      ) : (
        <View style={[styles.deptScopeBanner, { backgroundColor: isDark ? '#003829' : '#E6F4EA', borderColor: theme.primaryContainer }]}>
          <Ionicons name="school-outline" size={16} color={theme.primary} />
          <Text style={[styles.deptScopeText, { color: theme.primary }]}>
            Department: {studentProfile?.department || 'Faculty of Computing'}
          </Text>
        </View>
      )}

      {/* Content List */}
      <ScrollView
        contentContainerStyle={styles.scrollList}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="small" color={theme.primary} />
          </View>
        ) : activeTab === 'past_questions' ? (
          pastQuestions.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons name="folder-open-outline" size={38} color={theme.textMuted} />
              <Text style={[styles.emptyText, { color: theme.textMuted }]}>
                No past questions match your selected filters.
              </Text>
            </View>
          ) : (
            pastQuestions.map((pq) => (
              <Pressable
                key={pq.id}
                onPress={() => handleOpenPqInApp(pq)}
                style={({ pressed }) => [
                  styles.pqCard,
                  { backgroundColor: theme.card, borderColor: theme.cardBorder, opacity: pressed ? 0.92 : 1 }
                ]}
              >
                <View style={styles.pqTopRow}>
                  <View style={[styles.coursePill, { backgroundColor: isDark ? '#006A4E30' : '#E6F4EA' }]}>
                    <Text style={[styles.courseCodeText, { color: theme.primary }]}>
                      {pq.course_code}
                    </Text>
                  </View>
                  <View style={[styles.deptTag, { backgroundColor: theme.surface, borderColor: theme.cardBorder }]}>
                    <Text style={[styles.deptTagText, { color: theme.textSecondary }]}>
                      {pq.department_code} • {pq.level}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }} />
                  <View style={styles.dlBadge}>
                    <Ionicons name="download-outline" size={12} color={theme.textMuted} />
                    <Text style={[styles.dlCountText, { color: theme.textMuted }]}>
                      {pq.download_count}
                    </Text>
                  </View>
                </View>

                <Text style={[styles.pqTitle, { color: theme.textPrimary }]} numberOfLines={2}>
                  {pq.course_title}
                </Text>

                <View style={styles.pqFooterRow}>
                  <Text style={[styles.examMetaText, { color: theme.textMuted }]}>
                    {pq.exam_type} • {pq.session}
                  </Text>
                  <View style={styles.viewLinkRow}>
                    <Text style={[styles.viewLinkText, { color: theme.primary }]}>View Paper</Text>
                    <Ionicons name="chevron-forward" size={14} color={theme.primary} />
                  </View>
                </View>
              </Pressable>
            ))
          )
        ) : curricula.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={[styles.emptyText, { color: theme.textMuted }]}>
              No official curriculum found for your department.
            </Text>
          </View>
        ) : (
          curricula.map((cur) => (
            <View
              key={cur.id}
              style={[styles.pqCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}
            >
              <View style={styles.pqTopRow}>
                <View style={[styles.coursePill, { backgroundColor: isDark ? '#006A4E30' : '#DCFCE7' }]}>
                  <Text style={{ color: isDark ? '#83D7B4' : '#15803D', fontWeight: '800', fontSize: 10 }}>
                    OFFICIAL CURRICULUM
                  </Text>
                </View>
                <Text style={[styles.examMetaText, { color: theme.textMuted }]}>
                  {cur.department_code}
                </Text>
              </View>

              <Text style={[styles.pqTitle, { color: theme.textPrimary, marginVertical: 8 }]}>
                {cur.title}
              </Text>

              <TactileButton
                title="View Curriculum In-App"
                variant="secondary"
                onPress={() => handleOpenCurriculumInApp(cur)}
                style={{ marginTop: 4 }}
              />
            </View>
          ))
        )}
      </ScrollView>

      {/* In-App Document Viewer Modal */}
      <Modal
        visible={viewerVisible}
        animationType="slide"
        onRequestClose={() => setViewerVisible(false)}
      >
        <View style={[styles.viewerContainer, { backgroundColor: theme.surface }]}>
          <View style={[styles.viewerTopBar, { backgroundColor: theme.card, borderBottomColor: theme.cardBorder, paddingTop: Math.max(insets.top, 12) + 8 }]}>
            <Pressable onPress={() => setViewerVisible(false)} style={styles.viewerCloseBtn}>
              <Ionicons name="arrow-back" size={22} color={theme.textPrimary} />
            </Pressable>
            <View style={{ flex: 1 }}>
              <Text style={[styles.viewerTitle, { color: theme.textPrimary }]} numberOfLines={1}>
                {viewerDoc?.title || 'Document Reader'}
              </Text>
              <Text style={[styles.viewerSub, { color: theme.textMuted }]} numberOfLines={1}>
                {viewerDoc?.subtitle || ''}
              </Text>
            </View>
            {!!viewerDoc?.file_type && (
              <View style={[styles.fileTypeBadge, { backgroundColor: isDark ? '#006A4E40' : '#E6F4EA' }]}>
                <Text style={[styles.fileTypeText, { color: theme.primary }]}>
                  {String(viewerDoc.file_type).toUpperCase()}
                </Text>
              </View>
            )}
          </View>

          {(() => {
            const readerHtml = buildFallbackReaderHtml(viewerDoc, isDark);
            if (viewerLoading) {
              return (
                <View style={styles.readerLoadingWrap}>
                  <ActivityIndicator size="large" color={theme.primary} />
                  <Text style={[styles.emptyText, { color: theme.textMuted, marginTop: 10 }]}>
                    Opening document reader...
                  </Text>
                </View>
              );
            }
            if (readerHtml) {
              return Platform.OS === 'web' ? (
                <iframe
                  title={viewerDoc?.title || 'Document Reader'}
                  srcDoc={readerHtml}
                  style={{ flex: 1, width: '100%', height: '100%', border: 'none' }}
                />
              ) : (
                <WebView
                  originWhitelist={['*']}
                  source={{ html: readerHtml }}
                  style={styles.webView}
                  javaScriptEnabled
                  domStorageEnabled
                  mixedContentMode="compatibility"
                  allowFileAccess
                  scalesPageToFit
                  builtInZoomControls
                  displayZoomControls={false}
                  startInLoadingState
                  renderLoading={() => (
                    <View style={styles.readerLoadingWrap}>
                      <ActivityIndicator size="large" color={theme.primary} />
                    </View>
                  )}
                />
              );
            }
            return (
              <View style={styles.readerLoadingWrap}>
                <Ionicons name="document-text-outline" size={40} color={theme.textMuted} />
                <Text style={[styles.emptyText, { color: theme.textMuted }]}>
                  Preview unavailable for this file. Tap Download below to save it to your device.
                </Text>
              </View>
            );
          })()}

          {/* Download Action Inside the Viewed Page */}
          <View style={[styles.viewerFooter, { backgroundColor: theme.card, borderTopColor: theme.cardBorder, paddingBottom: Math.max(insets.bottom, 16) + 8 }]}>
            <TactileButton
              title={
                downloadingInViewer
                  ? 'Downloading...'
                  : viewerDoc?.kind === 'pq'
                  ? 'Download Paper (+15 XP)'
                  : 'Download Official Curriculum'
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
    paddingHorizontal: 18,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  screenTitle: {
    fontSize: 19,
    fontWeight: '900',
  },
  screenSub: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 1,
  },
  vaultXpBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    gap: 4,
  },
  vaultXpText: {
    fontSize: 11,
    fontWeight: '800',
  },
  segmentedContainer: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 12,
    padding: 4,
    borderRadius: 14,
    borderWidth: 1,
  },
  tabToggleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: 10,
    gap: 6,
  },
  tabToggleText: {
    fontSize: 12,
    fontWeight: '700',
  },
  filterPanel: {
    marginHorizontal: 16,
    marginTop: 10,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    gap: 10,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    height: 42,
    borderRadius: 11,
    borderWidth: 1.2,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
  },
  dropdownRow: {
    flexDirection: 'row',
    gap: 10,
  },
  filterMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 2,
  },
  filterMetaText: {
    fontSize: 11,
    fontWeight: '600',
  },
  resetLink: {
    fontSize: 11,
    fontWeight: '800',
  },
  deptScopeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginTop: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  deptScopeText: {
    fontSize: 12,
    fontWeight: '800',
    flex: 1,
  },
  scrollList: {
    padding: 16,
    paddingBottom: 32,
    gap: 12,
  },
  loadingBox: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyBox: {
    padding: 36,
    alignItems: 'center',
    gap: 10,
  },
  emptyText: {
    fontSize: 13,
    textAlign: 'center',
  },
  pqCard: {
    padding: 15,
    borderRadius: 16,
    borderWidth: 1,
  },
  pqTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  coursePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 7,
  },
  courseCodeText: {
    fontSize: 11,
    fontWeight: '900',
  },
  deptTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 7,
    borderWidth: 1,
  },
  deptTagText: {
    fontSize: 10,
    fontWeight: '700',
  },
  dlBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  dlCountText: {
    fontSize: 11,
    fontWeight: '700',
  },
  pqTitle: {
    fontSize: 14,
    fontWeight: '800',
    lineHeight: 20,
    marginBottom: 10,
  },
  pqFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#00000010',
  },
  examMetaText: {
    fontSize: 11,
    fontWeight: '600',
  },
  viewLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  viewLinkText: {
    fontSize: 12,
    fontWeight: '800',
  },
  viewerContainer: {
    flex: 1,
  },
  viewerTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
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
  fileTypeBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  fileTypeText: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  webView: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  readerLoadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 10,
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
