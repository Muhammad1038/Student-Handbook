import React from 'react';
import { View, ActivityIndicator } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../api/AuthContext';
import { useTheme } from '../theme/ThemeContext';
import { Ionicons } from '@expo/vector-icons';

// Screens
import { LandingScreen } from '../screens/Auth/LandingScreen';
import { RegisterScreen } from '../screens/Auth/RegisterScreen';
import { LoginScreen } from '../screens/Auth/LoginScreen';
import { RoadmapScreen } from '../screens/Handbook/RoadmapScreen';
import { ModuleReaderScreen } from '../screens/Handbook/ModuleReaderScreen';
import { QuizScreen } from '../screens/Handbook/QuizScreen';
import { ResourceVaultScreen } from '../screens/Resources/ResourceVaultScreen';
import { CertificateScreen } from '../screens/Certification/CertificateScreen';
import { ProfileScreen } from '../screens/Profile/ProfileScreen';

const AuthStack = createNativeStackNavigator();
const RoadmapStack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const RoadmapStackNavigator = () => {
  return (
    <RoadmapStack.Navigator screenOptions={{ headerShown: false }}>
      <RoadmapStack.Screen name="Roadmap" component={RoadmapScreen} />
      <RoadmapStack.Screen name="ModuleReader" component={ModuleReaderScreen} />
      <RoadmapStack.Screen name="Quiz" component={QuizScreen} />
    </RoadmapStack.Navigator>
  );
};

const MainTabNavigator = () => {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, 8);

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: theme.card,
          borderTopColor: theme.cardBorder,
          borderTopWidth: 1,
          height: 54 + bottomInset,
          paddingBottom: bottomInset,
          paddingTop: 6,
        },
        tabBarActiveTintColor: theme.primary,
        tabBarInactiveTintColor: theme.textMuted,
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '700',
        },
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;
          if (route.name === 'RoadmapTab') {
            iconName = focused ? 'map' : 'map-outline';
          } else if (route.name === 'ResourcesTab') {
            iconName = focused ? 'folder' : 'folder-outline';
          } else if (route.name === 'CertificateTab') {
            iconName = focused ? 'ribbon' : 'ribbon-outline';
          } else if (route.name === 'ProfileTab') {
            iconName = focused ? 'person' : 'person-outline';
          }
          return <Ionicons name={iconName} size={22} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="RoadmapTab"
        component={RoadmapStackNavigator}
        options={{ tabBarLabel: 'Roadmap' }}
      />
      <Tab.Screen
        name="ResourcesTab"
        component={ResourceVaultScreen}
        options={{ tabBarLabel: 'Resources' }}
      />
      <Tab.Screen
        name="CertificateTab"
        component={CertificateScreen}
        options={{ tabBarLabel: 'Certificate' }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileScreen}
        options={{ tabBarLabel: 'Profile' }}
      />
    </Tab.Navigator>
  );
};

export const AppNavigator = () => {
  const { isAuthenticated, isLoading } = useAuth();
  const { theme, isDark } = useTheme();

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.surface, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      {isAuthenticated ? (
        <MainTabNavigator />
      ) : (
        <AuthStack.Navigator screenOptions={{ headerShown: false }} initialRouteName="Landing">
          <AuthStack.Screen name="Landing" component={LandingScreen} />
          <AuthStack.Screen name="Register" component={RegisterScreen} />
          <AuthStack.Screen name="Login" component={LoginScreen} />
        </AuthStack.Navigator>
      )}
    </NavigationContainer>
  );
};

