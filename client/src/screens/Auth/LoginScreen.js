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

export const LoginScreen = ({ navigation }) => {
  const { theme, isDark } = useTheme();
  const { login } = useAuth();

  const [identifier, setIdentifier] = useState('UG22SEN1031');
  const [password, setPassword] = useState('Password123!');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!identifier.trim() || !password.trim()) {
      Alert.alert('Required', 'Please enter your student identifier and password.');
      return;
    }

    try {
      setLoading(true);
      await login(identifier.trim(), password.trim());
    } catch (err) {
      if (!err.response) {
        Alert.alert(
          'Server Unreachable',
          `Cannot connect to ${DEFAULT_API_URL}.\n\nEnsure Django is running (runserver 0.0.0.0:8000) and your phone is on the same Wi-Fi.`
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
          {/* Minimalist Header */}
          <View style={styles.header}>
            <View style={[styles.brandCircle, { backgroundColor: theme.primaryContainer }]}>
              <Ionicons name="lock-closed-outline" size={26} color="#FFFFFF" />
            </View>
            <Text style={[styles.title, { color: theme.textPrimary }]}>
              Welcome Back
            </Text>
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
              Sign in with your Matriculation No or Temporary ID
            </Text>
          </View>

          {/* Clean Form Card */}
          <View style={[styles.card, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: theme.textPrimary }]}>Identifier</Text>
              <TextInput
                value={identifier}
                onChangeText={setIdentifier}
                placeholder="e.g. UG22SEN1031 or 202652587398JA"
                placeholderTextColor={theme.textMuted}
                autoCapitalize="none"
                style={[
                  styles.input,
                  { backgroundColor: theme.inputBg, borderColor: theme.inputBorder, color: theme.textPrimary }
                ]}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: theme.textPrimary }]}>Password</Text>
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Enter your password"
                placeholderTextColor={theme.textMuted}
                secureTextEntry
                style={[
                  styles.input,
                  { backgroundColor: theme.inputBg, borderColor: theme.inputBorder, color: theme.textPrimary }
                ]}
              />
            </View>

            <TactileButton
              title={loading ? 'Signing In...' : 'Sign In'}
              onPress={handleLogin}
              disabled={loading}
              style={{ marginTop: 8 }}
            />
          </View>

          {/* Minimal Footer Switcher */}
          <View style={styles.footerRow}>
            <Text style={[styles.footerText, { color: theme.textMuted }]}>
              Don't have an account?{' '}
            </Text>
            <Pressable onPress={() => navigation.navigate('Register')}>
              <Text style={[styles.footerLink, { color: theme.primary }]}>
                Register here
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
    paddingTop: 12,
    paddingBottom: 32,
  },
  header: {
    alignItems: 'center',
    marginBottom: 28,
  },
  brandCircle: {
    width: 58,
    height: 58,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13,
    fontWeight: '400',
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
    fontSize: 13,
    fontWeight: '600',
  },
  input: {
    height: 48,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 14,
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
