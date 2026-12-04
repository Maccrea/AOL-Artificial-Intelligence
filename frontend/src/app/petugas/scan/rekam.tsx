import { Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Vibration, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

import { SensorChartCard, useAxisSeries } from '@/components/scan/sensor-chart-card';
import { ThemedText } from '@/components/themed-text';
import { AppHeader } from '@/components/ui/app-header';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Icon, type IconName } from '@/components/ui/icon';
import { ProgressBar } from '@/components/ui/progress-bar';
import { Screen } from '@/components/ui/screen';
import { SCAN_STEPS, StepIndicator } from '@/components/ui/step-indicator';
import { RECORD_DURATION_MS } from '@/constants/app';
import { Radius, Spacing } from '@/constants/theme';
import { useScanFlow } from '@/context/scan-flow';
import { useMotionRecorder } from '@/hooks/use-motion-recorder';
import { useTheme } from '@/hooks/use-theme';
import { formatSeconds, maskNik } from '@/utils/format';

type Phase = 'ready' | 'countdown' | 'recording';

const INSTRUCTIONS: { icon: IconName; text: string }[] = [
  { icon: 'phone', text: 'Masukkan HP ke saku celana depan peserta, layar menghadap ke paha.' },
  { icon: 'walk', text: 'Minta peserta berjalan lurus dengan langkah biasa sejauh ±10 meter.' },
  { icon: 'clock', text: 'Tekan Mulai. Setelah hitungan 3-2-1, perekaman berjalan 15 detik.' },
];

/** Section 2: Kalibrasi & perekaman gerak (accelerometer + gyroscope). */
export default function RekamScreen() {
  const theme = useTheme();
  const flow = useScanFlow();
  const recorder = useMotionRecorder({ durationMs: RECORD_DURATION_MS });
  const [phase, setPhase] = useState<Phase>('ready');
  const [count, setCount] = useState(3);

  const accel = useAxisSeries(recorder.samples, 'accel');
  const gyro = useAxisSeries(recorder.samples, 'gyro');

  // Hitung mundur 3-2-1 dengan getaran tiap detik.
  useEffect(() => {
    if (phase !== 'countdown') return;
    Vibration.vibrate(60);
    if (count === 0) {
      Vibration.vibrate(400);
      setPhase('recording');
      recorder.start();
      return;
    }
    const t = setTimeout(() => setCount((c) => c - 1), 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, count]);

  // Selesai merekam -> simpan ke flow -> ke halaman hasil.
  useEffect(() => {
    if (recorder.status !== 'done') return;
    Vibration.vibrate([0, 150, 100, 150]);
    flow.setRecording({ samples: recorder.samples, durationMs: RECORD_DURATION_MS });
    router.replace('/petugas/scan/hasil');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recorder.status]);

  if (!flow.citizen) return <Redirect href="/petugas/scan/identifikasi" />;

  const cancel = () => {
    recorder.reset();
    setCount(3);
    setPhase('ready');
  };

  const header = (
    <View>
      <AppHeader
        title="Perekaman Gerak"
        onBack={phase === 'ready' ? () => router.back() : undefined}
        right={<Avatar name={flow.citizen.name} size={32} />}
      />
      <View style={styles.steps}>
        <StepIndicator steps={SCAN_STEPS} current={1} />
      </View>
    </View>
  );

  if (phase === 'countdown') {
    return (
      <Screen edges={['top', 'bottom']} scroll={false} header={header} contentStyle={styles.countdownWrap}>
        <ThemedText type="heading" themeColor="textSecondary">
          Bersiap...
        </ThemedText>
        <Animated.View
          key={count}
          entering={ZoomIn.duration(350)}
          style={[styles.countCircle, { backgroundColor: theme.primary }]}>
          <ThemedText themeColor="onPrimary" style={styles.countText}>
            {count === 0 ? 'Mulai' : count}
          </ThemedText>
        </Animated.View>
        <ThemedText type="small" themeColor="textSecondary" style={styles.textCenter}>
          HP akan bergetar saat perekaman dimulai.
        </ThemedText>
        <Button title="Batal" variant="outline" onPress={cancel} />
      </Screen>
    );
  }

  if (phase === 'recording') {
    return (
      <Screen
        edges={['top', 'bottom']}
        header={header}
        footer={<Button title="Batalkan Perekaman" variant="danger" onPress={cancel} />}>
        <Card variant="filled" style={styles.timerCard}>
          <View style={styles.timerRow}>
            <View style={[styles.recDot, { backgroundColor: theme.danger }]} />
            <ThemedText type="smallBold" themeColor="danger">
              MEREKAM
            </ThemedText>
            <View style={styles.flex} />
            <ThemedText type="heading" style={styles.mono}>
              {formatSeconds(recorder.elapsedMs)} / {formatSeconds(RECORD_DURATION_MS)}
            </ThemedText>
          </View>
          <ProgressBar value={recorder.progress} color="danger" />
          <ThemedText type="caption" themeColor="textSecondary">
            Minta peserta terus berjalan sampai HP bergetar lagi.
          </ThemedText>
        </Card>
        <SensorChartCard title="Accelerometer" subtitle="Percepatan (m/s²) · X Y Z" icon="pulse" series={accel} live />
        <SensorChartCard title="Gyroscope" subtitle="Rotasi (rad/s) · X Y Z" icon="sensor" series={gyro} live />
      </Screen>
    );
  }

  // phase === 'ready'
  return (
    <Screen
      edges={['top', 'bottom']}
      header={header}
      footer={
        <Button
          title="Mulai Rekam"
          icon="walk"
          size="lg"
          onPress={() => {
            setCount(3);
            setPhase('countdown');
          }}
        />
      }>
      <View style={styles.titleBlock}>
        <ThemedText type="title">Siapkan perangkat</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Peserta: {flow.citizen.name} · NIK {maskNik(flow.citizen.nik)}
        </ThemedText>
      </View>

      <View style={[styles.illustration, { backgroundColor: theme.primarySoft }]}>
        <Icon name="phone" size={44} color="primary" />
        <Icon name="chevronRight" size={20} color="primary" />
        <Icon name="walk" size={56} color="primary" />
      </View>

      <View style={styles.instructions}>
        {INSTRUCTIONS.map((step, i) => (
          <View key={step.text} style={styles.instructionRow}>
            <View style={[styles.stepNumber, { backgroundColor: theme.backgroundElement }]}>
              <ThemedText type="smallBold">{i + 1}</ThemedText>
            </View>
            <ThemedText type="default" style={styles.flex}>
              {step.text}
            </ThemedText>
          </View>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  steps: {
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.three,
  },
  titleBlock: {
    gap: Spacing.one,
  },
  illustration: {
    height: 150,
    borderRadius: Radius.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
  },
  instructions: {
    gap: Spacing.three,
  },
  instructionRow: {
    flexDirection: 'row',
    gap: Spacing.three,
    alignItems: 'flex-start',
  },
  stepNumber: {
    width: 28,
    height: 28,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: {
    flex: 1,
  },
  countdownWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.four,
  },
  countCircle: {
    width: 180,
    height: 180,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: {
    fontSize: 72,
    lineHeight: 80,
    fontWeight: 800,
  },
  textCenter: {
    textAlign: 'center',
  },
  timerCard: {
    gap: Spacing.two + 2,
  },
  timerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  recDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  mono: {
    fontVariant: ['tabular-nums'],
  },
});
