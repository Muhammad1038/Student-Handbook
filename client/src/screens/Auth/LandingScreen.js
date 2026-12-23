import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  StatusBar,
  Pressable,
  Image
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../theme/ThemeContext';
import { TactileButton } from '../../components/TactileButton';
import { Ionicons } from '@expo/vector-icons';

const SCHOOL_LOGO = require('../../../assets/school_logo.png');

export const LandingScreen = ({ navigation }) => {
  const { theme, isDark } = useTheme();

  return (
    <SafeAreaView edges={['top', 'bottom']} style={[styles.container, { backgroundColor: theme.surface }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Official School Logo & Title */}
        <View style={styles.brandHeader}>
          <View style={[styles.crestCircle, { backgroundColor: '#FFFFFF', borderWidth: 1.5, borderColor: theme.cardBorder }]}>
            <Image source={SCHOOL_LOGO} style={styles.logoImg} resizeMode="contain" />
          </View>
          <Text style={[styles.brandTitle, { color: theme.textPrimary }]}>
            HandbookNWU
          </Text>
          <Text style={[styles.brandSubtitle, { color: theme.textMuted }]}>
            Faculty of Computing • Northwest University, Kano
          </Text>
        </View>

        {/* Core Value Proposition Cards (Minimalist & Clear) */}
        <View style={styles.cardsContainer}>
          {/* Card 1: Interactive E-Handbook */}
          <View style={[styles.aimCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
            <View style={[styles.cardIconBox, { backgroundColor: isDark ? '#003829' : '#E6F4EA' }]}>
              <Ionicons name="book-outline" size={24} color={theme.primary} />
            </View>
            <View style={styles.cardTextBox}>
              <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>
                Interactive Student Handbook
              </Text>
              <Text style={[styles.cardDesc, { color: theme.textSecondary }]}>
                Master academic regulations, examination codes, and campus policies through guided modules with QR-verified certification.
              </Text>
            </View>
          </View>

          {/* Card 2: Faculty Resource Vault */}
          <View style={[styles.aimCard, { backgroundColor: theme.card, borderColor: theme.cardBorder }]}>
            <View style={[styles.cardIconBox, { backgroundColor: isDark ? '#3D2A00' : '#FEF3C7' }]}>
              <Ionicons name="folder-open-outline" size={24} color={theme.secondary} />
            </View>
            <View style={styles.cardTextBox}>
              <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>
                Faculty Resource Vault
              </Text>
              <Text style={[styles.cardDesc, { color: theme.textSecondary }]}>
                Instant access to authentic past examination papers and accredited course curriculum across SEN, CSC, CYB, and ICT.
              </Text>
            </View>
          </View>
        </View>

        {/* Minimal Action Buttons */}
        <View style={styles.actionContainer}>
          <TactileButton
            title="Get Started"
            onPress={() => navigation.navigate('Register')}
            style={styles.primaryBtn}
          />

          <TactileButton
            title="Sign In to Existing Account"
            variant="ghost"
            onPress={() => navigation.navigate('Login')}
            style={styles.secondaryBtn}
          />
        </View>

        {/* Subtle Institutional Tag */}
        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: theme.textMuted }]}>
            Student Affairs Division • Academic Year 2025/2026
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 40,
    paddingBottom: 24,
    justifyContent: 'space-between',
  },
  brandHeader: {
    alignItems: 'center',
    marginBottom: 36,
  },
  crestCircle: {
    width: 88,
    height: 88,
    borderRadius: 22,
    padding: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  logoImg: {
    width: '100%',
    height: '100%',
  },
  brandTitle: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
    marginBottom: 6,
  },
  brandSubtitle: {
    fontSize: 13,
    fontWeight: '500',
    textAlign: 'center',
  },
  cardsContainer: {
    gap: 16,
    marginBottom: 36,
  },
  aimCard: {
    flexDirection: 'row',
    padding: 18,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'flex-start',
  },
  cardIconBox: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  cardTextBox: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
  },
  cardDesc: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '400',
  },
  actionContainer: {
    gap: 10,
    marginBottom: 20,
  },
  primaryBtn: {
    width: '100%',
  },
  secondaryBtn: {
    width: '100%',
  },
  footer: {
    alignItems: 'center',
    marginTop: 8,
  },
  footerText: {
    fontSize: 11,
    fontWeight: '500',
    letterSpacing: 0.2,
  },
});

