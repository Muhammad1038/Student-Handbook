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
import { Ionicons } from '@expo/vector-icons';

const SCHOOL_LOGO = require('../../../assets/school_logo.png');

export const LoginScreen = ({ navigation }) => {
  const { theme } = useTheme();
  const { login } = useAuth();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const passwordRef = useRef(null);

  const handleLogin = async () => {
    Keyboard.dismiss();
    const normalizedId = identifier.trim().toUpperCase();
    if (!normalizedId || !password.trim()) {
      Alert.alert('Required Fields', 'Please enter your registration number and password.');
      return;
    }

    try {
      setLoading(true);
      await login(normalizedId, password.trim());
    } catch (err) {
      if (!err.response) {
        Alert.alert(
          'Server Unreachable',
          `Cannot connect to ${DEFAULT_API_URL}.\n\nPlease check your internet connection and try again.`
        );
      } else {
        const msg = err.response?.data?.detail ||
                    err.response?.data?.non_field_errors?.[0] ||
                    'Invalid credentials. Please verify your identifier and password.';
        Alert.alert('Sign In Failed', msg);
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
            {/* Top Navigation Bar */}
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
              <Text style={[styles.navTitle, { color: theme.textMuted }]}>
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
              {/* Official School Logo & Header */}
              <View style={styles.header}>
                <View style={[styles.logoFrame, { borderColor: theme.cardBorder }]}>
                  <Image source={SCHOOL_LOGO} style={styles.logoImg} resizeMode="contain" />
                </View>
                <Text style={[styles.title, { color: theme.textPrimary }]}>
                  Welcome Back
                </Text>
                <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                  Sign in with your Matriculation Number or JAMB ID
                </Text>
              </View>

              {/* Clean Form Card */}
              <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
                <View style={styles.inputGroup}>
                  <Text style={[styles.label, { color: theme.textPrimary }]}>
                    Registration / JAMB Number
                  </Text>
                  <TextInput
                    value={identifier}
                    onChangeText={(t) => setIdentifier(t.toUpperCase().replace(/\s+/g, ''))}
                    placeholder="e.g. UG22SEN1031 or 202652587398JA"
                    placeholderTextColor={theme.textMuted}
                    autoCapitalize="characters"
                    autoCorrect={false}
                    returnKeyType="next"
                    onSubmitEditing={() => passwordRef.current?.focus()}
                    blurOnSubmit={false}
                    style={[
                      styles.input,
                      { backgroundColor: theme.inputBg, borderColor: theme.inputBorder, color: theme.textPrimary }
                    ]}
                  />
                </View>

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
                      placeholder="Enter your password"
                      placeholderTextColor={theme.textMuted}
                      secureTextEntry={!showPassword}
                      returnKeyType="done"
                      onSubmitEditing={handleLogin}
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
                  title={loading ? 'Signing In...' : 'Sign In'}
                  onPress={handleLogin}
                  disabled={loading}
                  style={{ marginTop: 6 }}
                />
              </View>

              {/* Footer Switcher */}
              <View style={styles.footerRow}>
                <Text style={[styles.footerText, { color: theme.textMuted }]}>
                  Don't have an account?{' '}
                </Text>
                <Pressable onPress={() => navigation.navigate('Register')}>
                  <Text style={[styles.footerLink, { color: theme.primary }]}>
                    Create account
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
  navTitle: {
    fontSize: 12,
    fontWeight: '700',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  logoFrame: {
    width: 82,
    height: 82,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    padding: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  logoImg: {
    width: '100%',
    height: '100%',
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13,
    textAlign: 'center',
  },
  card: {
    padding: 20,
    borderRadius: 18,
    borderWidth: 1,
    gap: 16,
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
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
  },
  footerText: {
    fontSize: 13,
  },
  footerLink: {
    fontSize: 13,
    fontWeight: '700',
  },
});
