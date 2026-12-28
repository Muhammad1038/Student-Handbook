import React, { useState } from 'react';
import { Pressable, Text, StyleSheet, View } from 'react-native';
import { useTheme } from '../theme/ThemeContext';

export const TactileButton = ({
  title,
  onPress,
  variant = 'primary', // 'primary', 'secondary', 'ghost', 'danger'
  icon = null,
  disabled = false,
  style,
  textStyle,
}) => {
  const { theme, isDark } = useTheme();
  const [pressed, setPressed] = useState(false);

  let bgColor = theme.primaryContainer;
  let lipColor = theme.shadowLipPrimary;
  let textColor = '#FFFFFF';

  if (variant === 'secondary') {
    bgColor = isDark ? theme.secondaryContainer : theme.secondary;
    lipColor = theme.shadowLipSecondary;
    textColor = '#FFFFFF';
  } else if (variant === 'ghost') {
    bgColor = theme.card;
    lipColor = theme.shadowLipGhost;
    textColor = theme.primary;
  } else if (variant === 'danger') {
    bgColor = theme.error;
    lipColor = '#690005';
    textColor = '#FFFFFF';
  }

  if (disabled) {
    bgColor = isDark ? '#2D3449' : '#E2E8F0';
    lipColor = isDark ? '#171F33' : '#CBD5E1';
    textColor = isDark ? '#88938D' : '#94A3B8';
  }

  return (
    <View style={[styles.outerWrapper, style]}>
      <Pressable
        onPress={onPress}
        disabled={disabled}
        onPressIn={() => setPressed(true)}
        onPressOut={() => setPressed(false)}
        style={[
          styles.button,
          {
            backgroundColor: bgColor,
            borderBottomColor: lipColor,
            borderBottomWidth: pressed || disabled ? 0 : 4,
            transform: [{ translateY: pressed ? 3 : 0 }],
          },
        ]}
      >
        <View style={styles.contentRow}>
          {icon && <View style={styles.iconContainer}>{icon}</View>}
          <Text
            style={[
              styles.text,
              { color: textColor },
              variant === 'ghost' && { fontWeight: '700' },
              textStyle,
            ]}
          >
            {title}
          </Text>
        </View>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  outerWrapper: {
    marginVertical: 4,
  },
  button: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconContainer: {
    marginRight: 8,
  },
  text: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
});

