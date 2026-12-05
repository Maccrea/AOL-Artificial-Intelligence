import { createContext, use, useState, type PropsWithChildren } from 'react';

import type { Citizen, MotionRecording } from '@/types';

/**
 * Menyimpan data antar-step pemeriksaan petugas:
 * Identifikasi (citizen) -> Perekaman (recording) -> Hasil.
 */
type ScanFlowValue = {
  citizen: Citizen | null;
  recording: MotionRecording | null;
  setCitizen: (citizen: Citizen | null) => void;
  setRecording: (recording: MotionRecording | null) => void;
  reset: () => void;
};

const ScanFlowContext = createContext<ScanFlowValue | null>(null);

export function ScanFlowProvider({ children }: PropsWithChildren) {
  const [citizen, setCitizen] = useState<Citizen | null>(null);
  const [recording, setRecording] = useState<MotionRecording | null>(null);

  return (
    <ScanFlowContext
      value={{
        citizen,
        recording,
        setCitizen,
        setRecording,
        reset: () => {
          setCitizen(null);
          setRecording(null);
        },
      }}>
      {children}
    </ScanFlowContext>
  );
}

export function useScanFlow() {
  const ctx = use(ScanFlowContext);
  if (!ctx) throw new Error('useScanFlow harus dipakai di dalam <ScanFlowProvider>');
  return ctx;
}
