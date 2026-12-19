import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { Ionicons } from '@expo/vector-icons';

export const ModuleCard = ({
  module,
  onPress,
  onMatricRequiredPress,
}) => {
  const { theme, isDark } = useTheme();

  const isCompleted = module.is_completed;
  const isUnlocked = module.is_unlocked;
  const requiresMatric = module.requires_matric_upgrade;

  let borderColor = theme.cardBorder;
  let bgColor = theme.card;
  let statusBadge = null;

  if (isCompleted) {
    borderColor = isDark ? '#006A4E' : '#83D7B4';
    bgColor = isDark ? '#064E3B20' : '#DCFCE740';
    statusBadge = (
      <View style={[styles.badge, { backgroundColor: isDark ? '#064E3B' : '#DCFCE7' }]}>
        <Text style={[styles.badgeText, { color: isDark ? '#83D7B4' : '#15803D' }]}>
          ✓ COMPLETED ({module.highest_score}%)
        </Text>
      </View>
    );
  } else if (requiresMatric) {
    borderColor = theme.secondary;
    bgColor = isDark ? '#43210020' : '#FEF3C740';
    statusBadge = (
      <View style={[styles.badge, { backgroundColor: isDark ? '#6E3900' : '#FEF3C7' }]}>
        <Text style={[styles.badgeText, { color: isDark ? '#FFB77D' : '#904D00' }]}>
          ⚠️ MATRIC NUMBER REQUIRED
        </Text>
      </View>
    );
  } else if (isUnlocked) {
    borderColor = theme.primaryContainer;
    bgColor = isDark ? '#171F33' : '#FFFFFF';
    statusBadge = (
      <View style={[styles.badge, { backgroundColor: isDark ? '#006A4E' : '#E2E7FF' }]}>
        <Text style={[styles.badgeText, { color: isDark ? '#92E7C3' : '#00503A' }]}>
          ▶ ACTIVE QUEST
        </Text>
      </View>
    );
  } else {
    borderColor = theme.cardBorder;
    bgColor = isDark ? '#0E1626' : '#F1F5F9';
    statusBadge = (
      <View style={[styles.badge, { backgroundColor: isDark ? '#222A3D' : '#E2E8F0' }]}>
        <Text style={[styles.badgeText, { color: theme.textMuted }]}>
          🔒 LOCKED
        </Text>
      </View>
    );
  }

  const handlePress = () => {
    if (requiresMatric) {
      if (onMatricRequiredPress) onMatricRequiredPress(module);
    } else if (isUnlocked) {
      if (onPress) onPress(module);
    }
  };

  return (
    <Pressable
      onPress={handlePress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: bgColor,
          borderColor: borderColor,
          borderWidth: isUnlocked || requiresMatric ? 2 : 1,
          opacity: !isUnlocked && !requiresMatric ? 0.65 : 1,
          transform: [{ scale: pressed && (isUnlocked || requiresMatric) ? 0.98 : 1 }],
        },
      ]}
    >
      <View style={styles.headerRow}>
        <View style={styles.orderPill}>
          <Text style={[styles.orderText, { color: theme.primary }]}>
            MODULE {module.order}
          </Text>
        </View>
        {statusBadge}
      </View>

      <Text style={[styles.title, { color: theme.textPrimary }]}>
        {module.title}
      </Text>

      <Text style={[styles.description, { color: theme.textSecondary }]} numberOfLines={2}>
        {module.description}
      </Text>

      <View style={styles.footerRow}>
        <View style={styles.metaItem}>
          <Ionicons name="time-outline" size={13} color={theme.textMuted} />
          <Text style={[styles.metaText, { color: theme.textMuted }]}>
            {module.estimated_minutes} min read
          </Text>
        </View>

        {requiresMatric && (
          <Text style={[styles.actionPrompt, { color: theme.secondary }]}>
            Tap to link school number →
          </Text>
        )}
        {!requiresMatric && isUnlocked && !isCompleted && (
          <Text style={[styles.actionPrompt, { color: theme.primary }]}>
            Start reading →
          </Text>
        )}
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    padding: 16,
    marginVertical: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  orderPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: '#006A4E15',
  },
  orderText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
    lineHeight: 20,
    marginBottom: 4,
  },
  description: {
    fontSize: 12,
    lineHeight: 16,
    marginBottom: 10,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#00000010',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 11,
    fontWeight: '600',
  },
  actionPrompt: {
    fontSize: 11,
    fontWeight: '800',
  },
});

