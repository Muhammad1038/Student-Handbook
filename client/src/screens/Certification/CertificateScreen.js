import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, RefreshControl,
  ActivityIndicator, Alert, Linking, Image, Platform, Modal, Pressable
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { useTheme } from '../../theme/ThemeContext';
import { useAuth } from '../../api/AuthContext';
import api, { DEFAULT_API_URL, TOKEN_KEY } from '../../api/client';
import { TactileButton } from '../../components/TactileButton';
import { Ionicons } from '@expo/vector-icons';

export const CertificateScreen = ({ navigation }) => {
  const { theme, isDark } = useTheme();
  const { studentProfile } = useAuth();
  const insets = useSafeAreaInsets();

  const [certStatus, setCertStatus] = useState(null);
  const [progressSummary, setProgressSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [requesting, setRequesting] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadedUri, setDownloadedUri] = useState(null);
  const [verifying, setVerifying] = useState(false);
  const [verifyModalVisible, setVerifyModalVisible] = useState(false);
  const [verifyResult, setVerifyResult] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [statusRes, progRes] = await Promise.all([
        api.get('/certification/status/'),
        api.get('/handbook/progress/'),
      ]);
      setCertStatus(statusRes.data);
      setProgressSummary(progRes.data);
    } catch (e) {
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    const unsubscribe = navigation.addListener('focus', loadData);
    return unsubscribe;
  }, [navigation, loadData]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const handleRequestCertificate = async () => {
    if (studentProfile?.id_type === 'TEMP_ID') {
      Alert.alert(
        'Official Matriculation Required',
        'Certificates are permanent institutional credentials and cannot be issued under a Temporary ID. Please link your official Northwest University Matriculation Number on the Profile or Roadmap screen first.'
      );
      return;
    }

    try {
      setRequesting(true);
      const res = await api.post('/certification/request/');
      Alert.alert('Success', res.data.message);
      loadData();
    } catch (err) {
      const msg = err.response?.data?.detail || err.response?.data?.error || 'Unable to submit certificate request.';
      Alert.alert('Notice', msg);
    } finally {
      setRequesting(false);
    }
  };

  const handleDownloadPdf = async () => {
    const cert = certStatus?.certificate;
    if (!cert) return;

    const safeId = (studentProfile?.identifier || 'Student').replace(/[^a-zA-Z0-9_-]/g, '_');
    const filename = `HandbookNWU_Certificate_${safeId}.pdf`;

    try {
      setDownloading(true);

      if (Platform.OS === 'web') {
        const res = await api.get('/certification/download/', { responseType: 'blob' });
        const blobUrl = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
        const link = document.createElement('a');
        link.href = blobUrl;
        link.setAttribute('download', filename);
        document.body.appendChild(link);
        link.click();
        link.remove();
        window.URL.revokeObjectURL(blobUrl);
        Alert.alert('Downloaded', `${filename} downloaded successfully.`);
        return;
      }

      const token = await AsyncStorage.getItem(TOKEN_KEY);
      const downloadUrl = `${DEFAULT_API_URL}/certification/download/`;
      const localUri = `${FileSystem.documentDirectory}${filename}`;

      const result = await FileSystem.downloadAsync(downloadUrl, localUri, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      if (result.status !== 200) {
        throw new Error(`Server returned status ${result.status}`);
      }

      setDownloadedUri(result.uri);

      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(result.uri, {
          mimeType: 'application/pdf',
          UTI: 'com.adobe.pdf',
          dialogTitle: 'Save or Open Your Official Certificate',
        });
      } else {
        Alert.alert('Certificate Saved', `Certificate saved in-app at:\n${result.uri}`);
      }
    } catch (err) {
      const msg = err.response?.data?.detail || err.message || 'Unable to download certificate PDF.';
      Alert.alert('Download Failed', msg);
    } finally {
      setDownloading(false);
    }
  };

  const handleVerifyInApp = async () => {
    const refUuid = certStatus?.certificate?.reference_uuid;
    if (!refUuid) return;

    try {
      setVerifying(true);
      const res = await api.get(`/certification/verify/${refUuid}/`);
      setVerifyResult(res.data);
      setVerifyModalVisible(true);
    } catch (err) {
      const msg = err.response?.data?.message || 'Unable to verify certificate right now.';
      Alert.alert('Verification Error', msg);
    } finally {
      setVerifying(false);
    }
  };

  if (loading && !refreshing) {
    return (
      <View style={[styles.center, { backgroundColor: theme.surface }]}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  const isCompleted = progressSummary?.is_fully_completed;
  const completedModules = progressSummary?.completed_modules || 0;
  const totalModules = progressSummary?.total_modules || 0;
  const isApproved = certStatus?.is_approved;
  const hasRequested = certStatus?.has_requested;
  const isPending = hasRequested && certStatus?.status === 'PENDING';
  const isTempId = studentProfile?.id_type === 'TEMP_ID';
  const qrCodeUrl = certStatus?.certificate?.qr_code_url;

  return (
    <View style={[styles.container, { backgroundColor: theme.surface }]}>
      {/* Header */}
      <View style={[styles.topBar, { backgroundColor: theme.card, borderBottomColor: theme.cardBorder, paddingTop: Math.max(insets.top, 12) + 8 }]}>
        <Text style={[styles.screenTitle, { color: theme.textPrimary }]}>
          Verified Credential
        </Text>
        <Text style={[styles.screenSub, { color: theme.textMuted }]}>
          Northwest University QR-Verified Handbook Certificate
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        showsVerticalScrollIndicator={false}
      >
        {/* Certificate Display Card */}
        {isApproved ? (
          <View style={[styles.certCard, { backgroundColor: isDark ? '#171F33' : '#FFFDF7', borderColor: theme.secondary }]}>
            <View style={styles.certHeader}>
              <Text style={[styles.certUni, { color: theme.primary }]}>NORTHWEST UNIVERSITY, KANO</Text>
              <Text style={[styles.certFaculty, { color: theme.secondary }]}>FACULTY OF COMPUTING • STUDENT AFFAIRS DIVISION</Text>
              <View style={[styles.certDivider, { backgroundColor: theme.secondary }]} />
              <Text style={[styles.certTitle, { color: theme.textPrimary }]}>CERTIFICATE OF HANDBOOK MASTERY</Text>
            </View>

            <View style={styles.certBody}>
              <Text style={[styles.certProse, { color: theme.textMuted }]}>This is to officially certify that</Text>
              <Text style={[styles.studentName, { color: theme.textPrimary }]}>
                {certStatus?.certificate?.student_name?.toUpperCase()}
              </Text>
              <Text style={[styles.studentDetails, { color: theme.textSecondary }]}>
                {certStatus?.certificate?.student_identifier} • {certStatus?.certificate?.department}
              </Text>

              <Text style={[styles.certClause, { color: theme.textSecondary }]}>
                has completed the orientation modules and demonstrated verified mastery across all academic regulations, examination codes, and campus welfare guidelines.
              </Text>
            </View>

            {/* Seal & QR Footer */}
            <View style={styles.certFooter}>
              <Pressable onPress={handleVerifyInApp} style={styles.qrBox}>
                {qrCodeUrl ? (
                  <View style={styles.qrImageFrame}>
                    <Image
                      source={{ uri: qrCodeUrl }}
                      style={styles.qrImage}
                      resizeMode="contain"
                    />
                  </View>
                ) : (
                  <Ionicons name="qr-code-outline" size={54} color={theme.textPrimary} />
                )}
                <Text style={[styles.qrLabel, { color: theme.primary }]}>TAP OR SCAN TO VERIFY</Text>
              </Pressable>

              <View style={styles.sealBox}>
                <Text style={styles.sealStampText}>★ OFFICIAL SEAL ★</Text>
                <Text style={styles.sealSubText}>STUDENT AFFAIRS</Text>
              </View>
            </View>

            <View style={styles.uuidBox}>
              <Text style={[styles.uuidText, { color: theme.textMuted }]}>
                UUID: {certStatus?.certificate?.reference_uuid}
              </Text>
            </View>
          </View>
        ) : (
          <View style={[styles.statusCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
            <View style={[styles.statusIcon, { backgroundColor: isCompleted ? theme.primaryContainer : theme.secondary }]}>
              <Ionicons
                name={isPending ? 'hourglass-outline' : (isCompleted ? 'ribbon-outline' : 'lock-closed-outline')}
                size={32}
                color="#FFFFFF"
              />
            </View>

            <Text style={[styles.statusTitle, { color: theme.textPrimary }]}>
              {isPending
                ? 'Under Review'
                : (isCompleted
                  ? 'All Modules Completed'
                  : `${completedModules} of ${totalModules} Modules Completed`)}
            </Text>

            <Text style={[styles.statusDesc, { color: theme.textSecondary }]}>
              {isPending
                ? 'Awaiting clearance by Student Affairs. Your QR certificate will be available here once approved.'
                : (isCompleted
                  ? `You have satisfied the 70% mastery requirement across all ${totalModules} modules.`
                  : `Complete and pass all ${totalModules} handbook modules (≥70%) to unlock certificate issuance.`)}
            </Text>

            {isCompleted && isTempId && (
              <View style={[styles.warningBox, { backgroundColor: isDark ? '#432100' : '#FEF3C7' }]}>
                <Ionicons name="alert-circle" size={16} color={theme.secondary} />
                <Text style={[styles.warningText, { color: isDark ? '#FFB77D' : '#92400E' }]}>
                  Matriculation number required to issue official certificates. Link your matric number to proceed.
                </Text>
              </View>
            )}
          </View>
        )}

        {/* Action Controls */}
        {isApproved && (
          <>
            <TactileButton
              title={downloading ? 'Downloading PDF...' : 'Download Official Certificate (PDF) 📥'}
              onPress={handleDownloadPdf}
              disabled={downloading}
              style={{ marginTop: 16 }}
            />
            <TactileButton
              title={verifying ? 'Verifying...' : 'Verify Certificate Authenticity'}
              variant="secondary"
              onPress={handleVerifyInApp}
              disabled={verifying}
              style={{ marginTop: 10 }}
            />
            {!!downloadedUri && (
              <Text style={[styles.savedNote, { color: theme.primary }]}>
                ✓ Saved in-app and ready to share/save to Files.
              </Text>
            )}
          </>
        )}

        {!isApproved && !isPending && isCompleted && (
          <TactileButton
            title={requesting ? 'Submitting Request...' : 'Request Official Certificate 🎓'}
            variant="secondary"
            onPress={handleRequestCertificate}
            disabled={requesting}
            style={{ marginTop: 16 }}
          />
        )}

        {!isCompleted && (
          <TactileButton
            title="Continue Learning on Roadmap →"
            onPress={() => navigation.navigate('RoadmapTab')}
            style={{ marginTop: 16 }}
          />
        )}
      </ScrollView>

      {/* In-App Verification Modal */}
      <Modal
        visible={verifyModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setVerifyModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
            <View style={[styles.verifyBadge, { backgroundColor: isDark ? '#064E3B' : '#DCFCE7' }]}>
              <Ionicons name="shield-checkmark" size={18} color={isDark ? '#83D7B4' : '#15803D'} />
              <Text style={[styles.verifyBadgeText, { color: isDark ? '#83D7B4' : '#15803D' }]}>
                GENUINE CERTIFICATE
              </Text>
            </View>

            <View style={styles.verifyRow}>
              <Text style={[styles.verifyLabel, { color: theme.textMuted }]}>Student</Text>
              <Text style={[styles.verifyVal, { color: theme.textPrimary }]}>{verifyResult?.student_name}</Text>
            </View>
            <View style={styles.verifyRow}>
              <Text style={[styles.verifyLabel, { color: theme.textMuted }]}>Matric No</Text>
              <Text style={[styles.verifyVal, { color: theme.textPrimary }]}>{verifyResult?.identifier}</Text>
            </View>
            <View style={styles.verifyRow}>
              <Text style={[styles.verifyLabel, { color: theme.textMuted }]}>Department</Text>
              <Text style={[styles.verifyVal, { color: theme.textPrimary }]}>{verifyResult?.department}</Text>
            </View>
            <View style={styles.verifyRow}>
              <Text style={[styles.verifyLabel, { color: theme.textMuted }]}>Issued On</Text>
              <Text style={[styles.verifyVal, { color: theme.textPrimary }]}>{verifyResult?.issue_date}</Text>
            </View>
            <View style={styles.verifyRow}>
              <Text style={[styles.verifyLabel, { color: theme.textMuted }]}>Signatory</Text>
              <Text style={[styles.verifyVal, { color: theme.textPrimary }]}>{verifyResult?.signatory}</Text>
            </View>

            {!!certStatus?.certificate?.verify_url && (
              <TactileButton
                title="Open Web Verification Page"
                variant="secondary"
                onPress={() => Linking.openURL(certStatus.certificate.verify_url).catch(() => {})}
                style={{ marginTop: 14, width: '100%' }}
              />
            )}

            <TactileButton
              title="Close"
              variant="ghost"
              onPress={() => setVerifyModalVisible(false)}
              style={{ marginTop: 8, width: '100%' }}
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
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  screenTitle: {
    fontSize: 18,
    fontWeight: '900',
  },
  screenSub: {
    fontSize: 11,
    marginTop: 2,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  certCard: {
    borderRadius: 20,
    borderWidth: 2,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 4,
  },
  certHeader: {
    alignItems: 'center',
    textAlign: 'center',
  },
  certUni: {
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 1,
  },
  certFaculty: {
    fontSize: 9,
    fontWeight: '800',
    marginTop: 2,
  },
  certDivider: {
    width: 60,
    height: 2,
    marginVertical: 8,
  },
  certTitle: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  certBody: {
    alignItems: 'center',
    marginVertical: 14,
  },
  certProse: {
    fontSize: 11,
  },
  studentName: {
    fontSize: 18,
    fontWeight: '900',
    marginVertical: 4,
  },
  studentDetails: {
    fontSize: 11,
    fontWeight: '700',
  },
  certClause: {
    fontSize: 10,
    textAlign: 'center',
    lineHeight: 14,
    marginTop: 10,
    paddingHorizontal: 8,
    fontStyle: 'italic',
  },
  certFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#00000015',
  },
  qrBox: {
    alignItems: 'center',
  },
  qrImageFrame: {
    backgroundColor: '#FFFFFF',
    padding: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  qrImage: {
    width: 72,
    height: 72,
  },
  qrLabel: {
    fontSize: 7,
    fontWeight: '900',
    marginTop: 4,
  },
  sealBox: {
    borderWidth: 2,
    borderColor: '#D97706',
    borderStyle: 'dashed',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    transform: [{ rotate: '-6deg' }],
    alignItems: 'center',
  },
  sealStampText: {
    color: '#D97706',
    fontSize: 9,
    fontWeight: '900',
  },
  sealSubText: {
    color: '#D97706',
    fontSize: 8,
    fontWeight: '700',
  },
  uuidBox: {
    marginTop: 12,
    alignItems: 'center',
  },
  uuidText: {
    fontSize: 8,
    fontFamily: 'monospace',
  },
  statusCard: {
    borderRadius: 20,
    borderWidth: 1.5,
    padding: 24,
    alignItems: 'center',
    textAlign: 'center',
  },
  statusIcon: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  statusTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 6,
    textAlign: 'center',
  },
  statusDesc: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 17,
  },
  warningBox: {
    flexDirection: 'row',
    padding: 10,
    borderRadius: 10,
    gap: 8,
    marginTop: 14,
    alignItems: 'center',
  },
  warningText: {
    flex: 1,
    fontSize: 11,
    fontWeight: '600',
    lineHeight: 15,
  },
  savedNote: {
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 10,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: '#00000080',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    borderRadius: 20,
    padding: 20,
    borderWidth: 1.5,
  },
  verifyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    marginBottom: 14,
  },
  verifyBadgeText: {
    fontSize: 12,
    fontWeight: '800',
  },
  verifyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#00000010',
    gap: 12,
  },
  verifyLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  verifyVal: {
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
    textAlign: 'right',
  },
});

