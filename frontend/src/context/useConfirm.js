import { useContext } from 'react';
import { ConfirmContext } from './confirmContextValue';

export function useConfirm() {
  const context = useContext(ConfirmContext);
  if (!context) throw new Error('useConfirm phải được dùng bên trong ConfirmProvider');
  return context;
}
