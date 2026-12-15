import { useState, useCallback } from 'react';
import { authService } from '../services/authService';
import { AuthContext } from './authContextValue';

/**
 * AuthProvider - Quản lý trạng thái xác thực toàn ứng dụng.
 * Cung cấp: user, token, login, logout, register, updateAvatar.
 */
export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(() => {
    const savedToken = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');
    const savedRefreshToken = localStorage.getItem('refreshToken');
    const clearSavedAuth = () => {
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('user');
    };

    if (!savedToken || !savedUser) {
      if (savedToken || savedUser || savedRefreshToken) clearSavedAuth();
      return { token: null, user: null };
    }

    let user;
    try {
      user = JSON.parse(savedUser);
    } catch {
      clearSavedAuth();
      return { token: null, user: null };
    }

    if (!user || typeof user !== 'object' || Array.isArray(user)) {
      clearSavedAuth();
      return { token: null, user: null };
    }

    return { token: savedToken, user };
  });
  const { user, token } = auth;

  // Đăng nhập: gọi API → lưu token + refreshToken + user vào localStorage
  const login = useCallback(async (username, password) => {
    const result = await authService.login(username, password);
    const { token: jwt, refreshToken: refresh, fullName, username: name, role, avatarUrl } = result.data;
    const userData = { username: name, fullName: fullName || name, role, avatarUrl };

    localStorage.setItem('token', jwt);
    localStorage.setItem('refreshToken', refresh);
    localStorage.setItem('user', JSON.stringify(userData));
    setAuth({ token: jwt, user: userData });

    return userData;
  }, []);

  // Đăng ký tài khoản mới
  const register = useCallback(async (username, password, email, role, fullName) => {
    return await authService.register(username, password, email, role, fullName);
  }, []);

  // Đăng xuất: xóa tất cả dữ liệu xác thực
  const logout = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    setAuth({ token: null, user: null });
  }, []);

  // Cập nhật avatar (sau khi upload thành công)
  const updateAvatar = useCallback((avatarUrl) => {
    setAuth((prev) => {
      const updated = { ...prev.user, avatarUrl };
      localStorage.setItem('user', JSON.stringify(updated));
      return { ...prev, user: updated };
    });
  }, []);

  const value = {
    user,
    token,
    loading: false,
    isAuthenticated: !!token,
    login,
    register,
    logout,
    updateAvatar,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
