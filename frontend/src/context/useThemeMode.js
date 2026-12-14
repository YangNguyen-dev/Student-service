import { useContext } from 'react';
import { ThemeContext } from './themeContextValue';

export function useThemeMode() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useThemeMode phải được dùng bên trong ThemeProvider');
  return context;
}
