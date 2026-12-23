import React, { useState } from 'react';
import {
  View, Text, StyleSheet, Pressable, Modal, FlatList, Keyboard
} from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { Ionicons } from '@expo/vector-icons';

/**
 * Reusable, zero-dependency dropdown picker for Light & Dark modes.
 * Works consistently across Android, iOS, and Web.
 */
export const SelectDropdown = ({
  label,
  value,
  placeholder = 'Select an option',
  options = [], // [{ label, value, icon?, subtitle? }]
  onSelect,
  disabled = false,
  compact = false,
}) => {
  const { theme, isDark } = useTheme();
  const [open, setOpen] = useState(false);

  const selectedOption = options.find((opt) => opt.value === value);

  const handleOpen = () => {
    if (disabled) return;
    Keyboard.dismiss();
    setOpen(true);
  };

  return (
    <View style={compact ? styles.compactWrap : styles.wrap}>
      {!!label && (
        <Text style={[styles.label, { color: theme.textPrimary }]}>
          {label}
        </Text>
      )}

      <Pressable
        onPress={handleOpen}
        disabled={disabled}
        style={({ pressed }) => [
          compact ? styles.compactTrigger : styles.trigger,
          {
            backgroundColor: theme.inputBg,
            borderColor: open ? theme.primary : theme.inputBorder,
            opacity: disabled ? 0.55 : pressed ? 0.85 : 1,
          },
        ]}
      >
        <View style={styles.triggerLeft}>
          {selectedOption?.icon && (
            <Ionicons name={selectedOption.icon} size={15} color={theme.primary} />
          )}
          <Text
            numberOfLines={1}
            style={[
              compact ? styles.compactValueText : styles.valueText,
              { color: selectedOption ? theme.textPrimary : theme.textMuted },
            ]}
          >
            {selectedOption ? selectedOption.label : placeholder}
          </Text>
        </View>
        <Ionicons
          name={open ? 'chevron-up' : 'chevron-down'}
          size={16}
          color={theme.textMuted}
        />
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <Pressable style={styles.overlay} onPress={() => setOpen(false)}>
          <Pressable
            style={[
              styles.sheet,
              { backgroundColor: theme.card, borderColor: theme.cardBorder },
            ]}
            onPress={() => {}}
          >
            <View style={[styles.sheetHeader, { borderBottomColor: theme.cardBorder }]}>
              <Text style={[styles.sheetTitle, { color: theme.textPrimary }]}>
                {label || placeholder}
              </Text>
              <Pressable onPress={() => setOpen(false)} style={styles.closeBtn}>
                <Ionicons name="close" size={20} color={theme.textMuted} />
              </Pressable>
            </View>

            <FlatList
              data={options}
              keyExtractor={(item) => String(item.value)}
              renderItem={({ item }) => {
                const isSelected = item.value === value;
                return (
                  <Pressable
                    onPress={() => {
                      onSelect(item.value);
                      setOpen(false);
                    }}
                    style={[
                      styles.optionRow,
                      { borderBottomColor: theme.cardBorder },
                      isSelected && {
                        backgroundColor: isDark ? '#003829' : '#E6F4EA',
                      },
                    ]}
                  >
                    <View style={styles.optionLeft}>
                      {item.icon && (
                        <Ionicons
                          name={item.icon}
                          size={18}
                          color={isSelected ? theme.primary : theme.textSecondary}
                        />
                      )}
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            styles.optionLabel,
                            { color: isSelected ? theme.primary : theme.textPrimary },
                            isSelected && { fontWeight: '800' },
                          ]}
                        >
                          {item.label}
                        </Text>
                        {!!item.subtitle && (
                          <Text style={[styles.optionSub, { color: theme.textMuted }]}>
                            {item.subtitle}
                          </Text>
                        )}
                      </View>
                    </View>
                    {isSelected && (
                      <Ionicons name="checkmark-circle" size={18} color={theme.primary} />
                    )}
                  </Pressable>
                );
              }}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    gap: 6,
  },
  compactWrap: {
    flex: 1,
    gap: 4,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
  },
  trigger: {
    height: 48,
    borderWidth: 1.2,
    borderRadius: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  compactTrigger: {
    height: 42,
    borderWidth: 1.2,
    borderRadius: 11,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  triggerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  valueText: {
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
  },
  compactValueText: {
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: '#00000075',
    justifyContent: 'center',
    padding: 22,
  },
  sheet: {
    borderRadius: 18,
    borderWidth: 1.2,
    overflow: 'hidden',
    maxHeight: '65%',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
  },
  sheetTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  closeBtn: {
    padding: 4,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    gap: 10,
  },
  optionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  optionLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  optionSub: {
    fontSize: 11,
    marginTop: 2,
  },
});
