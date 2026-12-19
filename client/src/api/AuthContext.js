import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api, { TOKEN_KEY, REFRESH_KEY, USER_KEY, setAuthFailureHandler } from './client';

const AuthContext = createContext({
  user: null,
  studentProfile: null,
  isAuthenticated: false,
  isLoading: true,
  login: async () => {},
  register: async () => {},
  logout: async () => {},
  refreshProfile: async () => {},
  upgradeMatric: async () => {},
});

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [studentProfile, setStudentProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const handleForcedLogout = useCallback(() => {
    setUser(null);
    setStudentProfile(null);
  }, []);

  useEffect(() => {
    setAuthFailureHandler(handleForcedLogout);
    return () => setAuthFailureHandler(null);
  }, [handleForcedLogout]);

  useEffect(() => {
    loadStoredAuth();
  }, []);

  const loadStoredAuth = async () => {
    try {
      const token = await AsyncStorage.getItem(TOKEN_KEY);
      const storedUser = await AsyncStorage.getItem(USER_KEY);
      if (token && storedUser) {
        setUser(JSON.parse(storedUser));
        await fetchProfile();
      }
    } catch (e) {
    } finally {
      setIsLoading(false);
    }
  };

  const fetchProfile = useCallback(async () => {
    try {
      const res = await api.get('/auth/profile/');
      setStudentProfile(res.data);
      return res.data;
    } catch (e) {
      return null;
    }
  }, []);

  const login = async (username, password) => {
    const res = await api.post('/auth/login/', { username, password });
    const { access, refresh, user: userData, student_profile } = res.data;

    await AsyncStorage.setItem(TOKEN_KEY, access);
    await AsyncStorage.setItem(REFRESH_KEY, refresh);
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(userData));

    setUser(userData);
    setStudentProfile(student_profile || null);
    return res.data;
  };

  const register = async (payload) => {
    const res = await api.post('/auth/register/', payload);
    const { tokens, student_profile } = res.data;

    await AsyncStorage.setItem(TOKEN_KEY, tokens.access);
    await AsyncStorage.setItem(REFRESH_KEY, tokens.refresh);

    const userData = { username: payload.identifier, role: 'STUDENT' };
    await AsyncStorage.setItem(USER_KEY, JSON.stringify(userData));

    setUser(userData);
    setStudentProfile(student_profile);
    return res.data;
  };

  const upgradeMatric = async (matricNumber) => {
    const res = await api.post('/auth/upgrade-matric/', { matric_number: matricNumber });
    const { student_profile, tokens, new_identifier } = res.data;

    if (tokens?.access) {
      await AsyncStorage.setItem(TOKEN_KEY, tokens.access);
    }
    if (tokens?.refresh) {
      await AsyncStorage.setItem(REFRESH_KEY, tokens.refresh);
    }
    if (new_identifier) {
      const updatedUser = { ...(user || { role: 'STUDENT' }), username: new_identifier };
      await AsyncStorage.setItem(USER_KEY, JSON.stringify(updatedUser));
      setUser(updatedUser);
    }

    setStudentProfile(student_profile);
    return res.data;
  };

  const logout = async () => {
    await AsyncStorage.multiRemove([TOKEN_KEY, REFRESH_KEY, USER_KEY]);
    setUser(null);
    setStudentProfile(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        studentProfile,
        isAuthenticated: !!user,
        isLoading,
        login,
        register,
        logout,
        refreshProfile: fetchProfile,
        upgradeMatric,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
