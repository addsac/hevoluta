'use client';

import type { RoutineReceipt } from 'lib/routine';
import { createContext, Dispatch, ReactNode, useCallback, useContext, useState } from 'react';

const RoutineContext = createContext<{
  receipt: RoutineReceipt | null;
  showReceipt: Dispatch<RoutineReceipt>;
  dismissReceipt: () => void;
} | null>(null);

export function RoutineCartProvider({ children }: { children: ReactNode }) {
  const [receipt, showReceipt] = useState<RoutineReceipt | null>(null);
  const dismissReceipt = useCallback(() => showReceipt(null), []);
  return (
    <RoutineContext.Provider value={{ receipt, showReceipt, dismissReceipt }}>
      {children}
    </RoutineContext.Provider>
  );
}

export function useRoutineCart() {
  return useContext(RoutineContext)!;
}
