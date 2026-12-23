import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  TouchableWithoutFeedback,
  Keyboard,
  Platform,
  Alert,
  Pressable,
  Image
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../theme/ThemeContext';
import { useAuth } from '../../api/AuthContext';
import { DEFAULT_API_URL } from '../../api/client';
import { TactileButton } from '../../components/TactileButton';
import { SelectDropdown } from '../../components/SelectDropdown';
import { Ionicons } from '@expo/vector-icons';

const SCHOOL_LOGO = require('../../../assets/school_logo.png');

const DEPT_CODE_TO_NAME = {
  SEN: 'Software Engineering',
  CSC: 'Computer Science',
  CYB: 'Cybersecurity',
  ICT: 'Information and Communication Technology',
};

const DEPARTMENT_OPTIONS = [
  { label: 'Software Engineering', value: 'Software Engineering', subtitle: 'Code: SEN (e.g. UG22SEN1031)', icon: 'code-slash-outline' },
  { label: 'Computer Science', value: 'Computer Science', subtitle: 'Code: CSC (e.g. UG22CSC1031)', icon: 'terminal-outline' },
  { label: 'Cybersecurity', value: 'Cybersecurity', subtitle: 'Code: CYB (e.g. UG22CYB1031)', icon: 'shield-checkmark-outline' },
  { label: 'Information & Comm. Tech. (ICT)', value: 'Information and Communication Technology', subtitle: 'Code: ICT (e.g. UG22ICT1031)', icon: 'hardware-chip-outline' },
];

const LEVEL_OPTIONS = [
  { label: '100 Level', value: '100L' },
  { label: '200 Level', value: '200L' },
  { label: '300 Level', value: '300L' },
  { label: '400 Level', value: '400L' },
  { label: 'Spill-Over', value: 'Spill-Over' },
];

const MATRIC_REGEX = /^UG\d{2}(SEN|CSC|CYB|ICT)\d{4}$/;
const TEMP_ID_REGEX = /^\d{12}[A-Z]{2}$/;

export const RegisterScreen = ({ navigation }) => {
  const { theme } = useTheme();
  const { register } = useAuth();

  const [idType, setIdType] = useState('MATRIC'); // 'MATRIC' | 'TEMP_ID'
  const [identifier, setIdentifier] = useState('');
  const [fullName, setFullName] = useState('');
  const [department, setDepartment] = useState('');
  const [level, setLevel] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const fullNameRef = useRef(null);
  const passwordRef = useRef(null);

  const handleIdentifierChange = (text) => {
    const cleaned = text.toUpperCase().replace(/\s+/g, '');
    setIdentifier(cleaned);
    if (idType === 'MATRIC') {
      const codeMatch = cleaned.match(/^UG\d{2}(SEN|CSC|CYB|ICT)/);
      if (codeMatch && DEPT_CODE_TO_NAME[codeMatch[1]]) {
        setDepartment(DEPT_CODE_TO_NAME[codeMatch[1]]);
      }
    }
  };

  const handleIdTypeChange = (type) => {
    Keyboard.dismiss();
    setIdType(type);
    setIdentifier('');
    if (type === 'TEMP_ID') {
      setDepartment('');
      setLevel('100L');
    } else {
      setDepartment('');
      setLevel('');
    }
  };

  const handleRegister = async () => {
    Keyboard.dismiss();
    const normalizedId = identifier.trim().toUpperCase();

    if (idType === 'TEMP_ID') {
      if (!normalizedId || !fullName.trim() || !password.trim()) {
        Alert.alert('Required Fields', 'Please enter your JAMB number, full name, and password.');
        return;
      }
    } else {
      if (!normalizedId || !fullName.trim() || !department || !level || !password.trim()) {
        Alert.alert('Required Fields', 'Please fill in all fields and select your department and level.');
        return;
      }
    }

    if (password.trim().length < 6) {
      Alert.alert('Weak Password', 'Password must be at least 6 characters long.');
      return;
    }

    if (idType === 'TEMP_ID' && !TEMP_ID_REGEX.test(normalizedId)) {
      Alert.alert(
        'Invalid JAMB Number',
        'Expected 12 digits followed by 2 letters (e.g., 202652587398JA).'
      );
      return;
    }

    if (idType === 'MATRIC') {
      const m = normalizedId.match(MATRIC_REGEX);
      if (!m) {
        Alert.alert(
          'Invalid Matriculation Number',
          'Expected format like UG22SEN1031, UG22CSC1031, UG22CYB1031, or UG22ICT1031.'
        );
        return;
      }
      const expectedDept = DEPT_CODE_TO_NAME[m[1]];
      if (expectedDept !== department) {
        Alert.alert(
          'Department Mismatch',
          `Registration number ${normalizedId} belongs to ${expectedDept}, not ${department}.`
        );
        return;
      }
    }

    try {
      setLoading(true);
      await register({
        id_type: idType,
        identifier: normalizedId,
        full_name: fullName.trim(),
        department: idType === 'TEMP_ID' ? '' : department,
        level: idType === 'TEMP_ID' ? '100L' : level,
        password: password.trim(),
      });
    } catch (err) {
      if (!err.response) {
        Alert.alert(
          'Server Unreachable',
          `Cannot connect to ${DEFAULT_API_URL}.\n\nPlease check your internet connection and try again.`
        );
      } else {
        const msg = err.response?.data?.identifier?.[0] ||
                    err.response?.data?.password?.[0] ||
                    err.response?.data?.error ||
                    'Registration failed. Please check your details.';
        Alert.alert('Registration Notice', msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView edges={['top', 'bottom']} style={[styles.container, { backgroundColor: theme.surface }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 10 : 0}
        style={{ flex: 1 }}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
          <View style={{ flex: 1 }}>
            {/* Top Nav Bar */}
            <View style={styles.navBar}>
              <Pressable
                onPress={() => {
                  Keyboard.dismiss();
                  navigation.navigate('Landing');
                }}
                style={({ pressed }) => [
                  styles.backButton,
                  { backgroundColor: theme.card, borderColor: theme.cardBorder, opacity: pressed ? 0.7 : 1 }
                ]}
              >
                <Ionicons name="arrow-back" size={20} color={theme.textPrimary} />
              </Pressable>
              <Text style={[styles.navStepText, { color: theme.textMuted }]}>
                Faculty of Computing • NWU
              </Text>
              <View style={{ width: 40 }} />
            </View>

            <ScrollView
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
            >
              {/* Clean Header with Official School Logo */}
              <View style={styles.header}>
                <View style={[styles.crestIcon, { backgroundColor: '#FFFFFF', borderWidth: 1.5, borderColor: theme.cardBorder }]}>
                  <Image source={SCHOOL_LOGO} style={styles.logoImg} resizeMode="contain" />
                </View>
                <Text style={[styles.title, { color: theme.textPrimary }]}>
                  Create Student Account
                </Text>
                <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                  Select your student status and complete your academic details
                </Text>
              </View>

              {/* Segmented Enrollment Mode Toggle */}
              <View style={[styles.segmentedWrapper, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
                <Pressable
                  onPress={() => handleIdTypeChange('MATRIC')}
                  style={[
                    styles.segmentBtn,
                    idType === 'MATRIC' && [styles.segmentActive, { backgroundColor: theme.primaryContainer }]
                  ]}
                >
                  <Text style={[
                    styles.segmentText,
                    { color: idType === 'MATRIC' ? '#FFFFFF' : theme.textMuted }
                  ]}>
                    Active Student (Matric)
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => handleIdTypeChange('TEMP_ID')}
                  style={[
                    styles.segmentBtn,
                    idType === 'TEMP_ID' && [styles.segmentActive, { backgroundColor: theme.primaryContainer }]
                  ]}
                >
                  <Text style={[
                    styles.segmentText,
                    { color: idType === 'TEMP_ID' ? '#FFFFFF' : theme.textMuted }
                  ]}>
                    Fresh Student (JAMB)
                  </Text>
                </Pressable>
              </View>

              {/* Structured Form Card */}
              <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
                {/* Identifier Input */}
                <View style={styles.inputGroup}>
                  <Text style={[styles.label, { color: theme.textPrimary }]}>
                    {idType === 'TEMP_ID' ? 'JAMB Registration Number' : 'Official Matriculation Number'}
                  </Text>
                  <TextInput
                    value={identifier}
                    onChangeText={handleIdentifierChange}
                    placeholder={idType === 'TEMP_ID' ? 'e.g. 202652587398JA' : 'e.g. UG22SEN1031'}
                    placeholderTextColor={theme.textMuted}
                    autoCapitalize="characters"
                    autoCorrect={false}
                    returnKeyType="next"
                    onSubmitEditing={() => fullNameRef.current?.focus()}
                    blurOnSubmit={false}
                    style={[
                      styles.input,
                      { backgroundColor: theme.inputBg, borderColor: theme.inputBorder, color: theme.textPrimary }
                    ]}
                  />
                  <Text style={[styles.helperText, { color: theme.textMuted }]}>
                    {idType === 'TEMP_ID'
                      ? '12 digits + 2 letters. Unlocks orientation Modules 1–3.'
                      : 'Department auto-aligns with your registration code (SEN, CSC, CYB, ICT).'}
                  </Text>
                </View>

                {/* Full Legal Name */}
                <View style={styles.inputGroup}>
                  <Text style={[styles.label, { color: theme.textPrimary }]}>Full Legal Name</Text>
                  <TextInput
                    ref={fullNameRef}
                    value={fullName}
                    onChangeText={setFullName}
                    placeholder="Enter surname and first name"
                    placeholderTextColor={theme.textMuted}
                    autoCapitalize="words"
                    returnKeyType="next"
                    onSubmitEditing={() => passwordRef.current?.focus()}
                    blurOnSubmit={false}
                    style={[
                      styles.input,
                      { backgroundColor: theme.inputBg, borderColor: theme.inputBorder, color: theme.textPrimary }
                    ]}
                  />
                </View>

                {/* Department & Level Dropdowns (Active Matriculated Students Only) */}
                {idType === 'MATRIC' ? (
                  <>
                    <SelectDropdown
                      label="Department"
                      value={department}
                      placeholder="Select your department"
                      options={DEPARTMENT_OPTIONS}
                      onSelect={setDepartment}
                    />

                    <SelectDropdown
                      label="Academic Level"
                      value={level}
                      placeholder="Select your level"
                      options={LEVEL_OPTIONS}
                      onSelect={setLevel}
                    />
                  </>
                ) : (
                  <View style={[styles.freshInfoBox, { backgroundColor: theme.inputBg, borderColor: theme.inputBorder }]}>
                    <Ionicons name="information-circle-outline" size={16} color={theme.primary} />
                    <Text style={[styles.freshInfoText, { color: theme.textSecondary }]}>
                      Fresh students start at 100 Level. Your department will be automatically assigned once you link your official Matriculation Number.
                    </Text>
                  </View>
                )}

                {/* Password with Visibility Toggle */}
                <View style={styles.inputGroup}>
                  <Text style={[styles.label, { color: theme.textPrimary }]}>Password</Text>
                  <View
                    style={[
                      styles.passwordRow,
                      { backgroundColor: theme.inputBg, borderColor: theme.inputBorder }
                    ]}
                  >
                    <TextInput
                      ref={passwordRef}
                      value={password}
                      onChangeText={setPassword}
                      placeholder="Minimum 6 characters"
                      placeholderTextColor={theme.textMuted}
                      secureTextEntry={!showPassword}
                      returnKeyType="done"
                      onSubmitEditing={handleRegister}
                      style={[styles.passwordInput, { color: theme.textPrimary }]}
                    />
                    <Pressable
                      onPress={() => setShowPassword((prev) => !prev)}
                      style={styles.eyeBtn}
                    >
                      <Ionicons
                        name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                        size={19}
                        color={theme.textMuted}
                      />
                    </Pressable>
                  </View>
                </View>

                <TactileButton
                  title={loading ? 'Creating Account...' : 'Create Account'}
                  onPress={handleRegister}
                  disabled={loading}
                  style={{ marginTop: 6 }}
                />
              </View>

              {/* Footer */}
              <View style={styles.footerRow}>
                <Text style={[styles.footerText, { color: theme.textMuted }]}>
                  Already have an account?{' '}
                </Text>
                <Pressable onPress={() => navigation.navigate('Login')}>
                  <Text style={[styles.footerLink, { color: theme.primary }]}>
                    Sign in
                  </Text>
                </Pressable>
              </View>
            </ScrollView>
          </View>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 6,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navStepText: {
    fontSize: 12,
    fontWeight: '700',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 42,
  },
  header: {
    alignItems: 'center',
    marginBottom: 18,
  },
  crestIcon: {
    width: 72,
    height: 72,
    borderRadius: 18,
    padding: 7,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  logoImg: {
    width: '100%',
    height: '100%',
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 13,
    textAlign: 'center',
  },
  segmentedWrapper: {
    flexDirection: 'row',
    borderRadius: 14,
    borderWidth: 1,
    padding: 4,
    marginBottom: 16,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  segmentActive: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  segmentText: {
    fontSize: 12,
    fontWeight: '700',
  },
  card: {
    padding: 18,
    borderRadius: 18,
    borderWidth: 1,
    gap: 14,
  },
  inputGroup: {
    gap: 6,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
  },
  input: {
    height: 48,
    borderWidth: 1.2,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 14,
  },
  helperText: {
    fontSize: 11,
    lineHeight: 15,
  },
  passwordRow: {
    height: 48,
    borderWidth: 1.2,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 14,
    paddingRight: 8,
  },
  passwordInput: {
    flex: 1,
    fontSize: 14,
    height: '100%',
  },
  eyeBtn: {
    padding: 6,
  },
  freshInfoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  freshInfoText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 22,
  },
  footerText: {
    fontSize: 13,
  },
  footerLink: {
    fontSize: 13,
    fontWeight: '700',
  },
});
