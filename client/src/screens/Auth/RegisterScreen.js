import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Pressable,
  SafeAreaView
} from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { useAuth } from '../../api/AuthContext';
import { DEFAULT_API_URL } from '../../api/client';
import { TactileButton } from '../../components/TactileButton';
import { Ionicons } from '@expo/vector-icons';

export const RegisterScreen = ({ navigation }) => {
  const { theme, isDark } = useTheme();
  const { register } = useAuth();

  const [idType, setIdType] = useState('TEMP_ID'); // 'TEMP_ID' or 'MATRIC'
  const [identifier, setIdentifier] = useState('202652587398JA');
  const [fullName, setFullName] = useState('Ibrahim Sani Musa');
  const [department, setDepartment] = useState('Software Engineering');
  const [level, setLevel] = useState('100L');
  const [password, setPassword] = useState('Password123!');
  const [loading, setLoading] = useState(false);

  const DEPT_CODE_TO_NAME = {
    SEN: 'Software Engineering',
    CSC: 'Computer Science',
    CYB: 'Cybersecurity',
    ICT: 'Information and Communication Technology',
  };
  const MATRIC_REGEX = /^UG\d{2}(SEN|CSC|CYB|ICT)\d{4}$/;
  const TEMP_ID_REGEX = /^\d{12}[A-Z]{2}$/;

  const departments = [
    'Software Engineering',
    'Computer Science',
    'Cybersecurity',
    'Information and Communication Technology'
  ];

  const levels = ['100L', '200L', '300L', '400L', 'Spill-Over'];

  const handleIdentifierChange = (text) => {
    const cleaned = text.toUpperCase();
    setIdentifier(cleaned);
    if (idType === 'MATRIC') {
      const codeMatch = cleaned.match(/^UG\d{2}(SEN|CSC|CYB|ICT)/);
      if (codeMatch && DEPT_CODE_TO_NAME[codeMatch[1]]) {
        setDepartment(DEPT_CODE_TO_NAME[codeMatch[1]]);
      }
    }
  };

  const handleIdTypeChange = (type) => {
    setIdType(type);
    if (type === 'TEMP_ID') {
      setIdentifier('202652587398JA');
      setLevel('100L');
    } else {
      setIdentifier('UG22SEN1031');
      setDepartment('Software Engineering');
      setLevel('200L');
    }
  };

  const handleRegister = async () => {
    const normalizedId = identifier.trim().toUpperCase();
    if (!normalizedId || !fullName.trim() || !password.trim()) {
      Alert.alert('Required Fields', 'Please complete all required fields.');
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
        department,
        level,
        password: password.trim(),
      });
    } catch (err) {
      if (!err.response) {
        Alert.alert(
          'Server Unreachable',
          `Cannot connect to ${DEFAULT_API_URL}.\n\nEnsure Django is running (runserver 0.0.0.0:8000) and your phone is on the same Wi-Fi.`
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
    <SafeAreaView style={[styles.container, { backgroundColor: theme.surface }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        {/* Navigation Bar with Back Action */}
        <View style={styles.navBar}>
          <Pressable
            onPress={() => navigation.navigate('Landing')}
            style={({ pressed }) => [
              styles.backButton,
              { backgroundColor: theme.card, borderColor: theme.cardBorder, opacity: pressed ? 0.7 : 1 }
            ]}
          >
            <Ionicons name="arrow-back" size={20} color={theme.textPrimary} />
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Minimalist Title */}
          <View style={styles.header}>
            <Text style={[styles.title, { color: theme.textPrimary }]}>
              Create Account
            </Text>
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
              Join the Northwest University handbook & resource learning track
            </Text>
          </View>

          {/* Clean Segmented Tab: Student Enrollment Mode */}
          <View style={[styles.segmentedWrapper, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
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
          </View>

          {/* Form Card */}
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
                style={[
                  styles.input,
                  { backgroundColor: theme.inputBg, borderColor: theme.inputBorder, color: theme.textPrimary }
                ]}
              />
            </View>

            {/* Full Legal Name */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: theme.textPrimary }]}>Full Legal Name</Text>
              <TextInput
                value={fullName}
                onChangeText={setFullName}
                placeholder="Surname Firstname Othernames"
                placeholderTextColor={theme.textMuted}
                style={[
                  styles.input,
                  { backgroundColor: theme.inputBg, borderColor: theme.inputBorder, color: theme.textPrimary }
                ]}
              />
            </View>

            {/* Department Selector */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: theme.textPrimary }]}>Department</Text>
              <View style={styles.chipsRow}>
                {departments.map((dept) => {
                  const isSelected = department === dept;
                  const shortName = dept.replace('Information and Communication Technology', 'ICT');
                  return (
                    <Pressable
                      key={dept}
                      onPress={() => setDepartment(dept)}
                      style={[
                        styles.chip,
                        { borderColor: isSelected ? theme.primary : theme.cardBorder },
                        isSelected && { backgroundColor: isDark ? '#003829' : '#E6F4EA' }
                      ]}
                    >
                      <Text style={[
                        styles.chipText,
                        { color: isSelected ? theme.primary : theme.textSecondary }
                      ]}>
                        {shortName}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Academic Level */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: theme.textPrimary }]}>Level</Text>
              <View style={styles.chipsRow}>
                {levels.map((lvl) => {
                  const isSelected = level === lvl;
                  return (
                    <Pressable
                      key={lvl}
                      onPress={() => setLevel(lvl)}
                      style={[
                        styles.lvlChip,
                        { borderColor: isSelected ? theme.primary : theme.cardBorder },
                        isSelected && { backgroundColor: isDark ? '#003829' : '#E6F4EA' }
                      ]}
                    >
                      <Text style={[
                        styles.chipText,
                        { color: isSelected ? theme.primary : theme.textSecondary }
                      ]}>
                        {lvl}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Password */}
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: theme.textPrimary }]}>Password</Text>
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Choose a secure password"
                placeholderTextColor={theme.textMuted}
                secureTextEntry
                style={[
                  styles.input,
                  { backgroundColor: theme.inputBg, borderColor: theme.inputBorder, color: theme.textPrimary }
                ]}
              />
            </View>

            <TactileButton
              title={loading ? 'Registering...' : 'Register & Begin'}
              onPress={handleRegister}
              disabled={loading}
              style={{ marginTop: 8 }}
            />
          </View>

          {/* Minimal Footer */}
          <View style={styles.footerRow}>
            <Text style={[styles.footerText, { color: theme.textMuted }]}>
              Already registered?{' '}
            </Text>
            <Pressable onPress={() => navigation.navigate('Login')}>
              <Text style={[styles.footerLink, { color: theme.primary }]}>
                Sign in
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  navBar: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 4,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 32,
  },
  header: {
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 13,
    fontWeight: '400',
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
    fontWeight: '600',
  },
  input: {
    height: 46,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 14,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  lvlChip: {
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
  },
  footerText: {
    fontSize: 13,
  },
  footerLink: {
    fontSize: 13,
    fontWeight: '700',
  },
});
