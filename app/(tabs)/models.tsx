import { useEffect } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useModels } from '../../src/state/modelStore';
import { estimatedModelRamMb } from '../../src/ai/deviceCapabilities';
import type { ModelAssessment } from '../../src/ai/types';
import { formatBytes, formatMb } from '../../src/utils/format';
import { colors, font, radius, spacing } from '../../src/theme';

export default function ModelsScreen() {
  const s = useModels();

  useEffect(() => {
    s.refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const installedIds = new Set(s.installed.map((m) => m.id));

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Models</Text>
        <Text style={styles.subtitle}>
          Free, open-weight AI that runs entirely on your device. No API keys, no usage bills.
        </Text>

        <DeviceCard />

        {s.loadStatus === 'loading' && <Banner text="Loading model into memory…" />}
        {s.loadStatus === 'ready' && <Banner text="A model is loaded and ready." tone="good" />}
        {s.loadError && <Banner text={`Load error: ${s.loadError}`} tone="bad" />}

        {s.assessments.map((a) => (
          <ModelCard
            key={a.model.id}
            assessment={a}
            installed={installedIds.has(a.model.id)}
            recommended={s.recommendedId === a.model.id}
            selected={s.selectedId === a.model.id}
          />
        ))}

        <Text style={styles.storage}>
          Total model storage: {formatBytes(s.storageBytes)}
        </Text>
        <Text style={styles.footnote}>
          Downloads use ordinary internet data (one time per model). Running a model uses battery
          but never costs money. Can't run a model? The Assistant still answers data questions in
          offline rule-based mode.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function DeviceCard() {
  const { profile } = useModels();
  if (!profile) return null;
  return (
    <View style={styles.deviceCard}>
      <Text style={styles.deviceTitle}>{profile.deviceName ?? 'This device'}</Text>
      <Text style={styles.deviceLine}>
        RAM: {formatMb(profile.totalRamMb)}
        {!profile.ramKnown ? ' (estimated)' : ''} · {profile.is64Bit ? '64-bit' : '32-bit'}
      </Text>
      {!profile.canRunLlmAtAll && (
        <Text style={styles.deviceWarn}>
          This device likely can't run an on-device model. The Assistant will use the free offline
          rule-based mode.
        </Text>
      )}
    </View>
  );
}

function Banner({ text, tone }: { text: string; tone?: 'good' | 'bad' }) {
  return (
    <View
      style={[
        styles.banner,
        tone === 'good' && { borderColor: colors.accentDim },
        tone === 'bad' && { borderColor: colors.danger },
      ]}
    >
      <Text style={styles.bannerText}>{text}</Text>
    </View>
  );
}

function ModelCard({
  assessment,
  installed,
  recommended,
  selected,
}: {
  assessment: ModelAssessment;
  installed: boolean;
  recommended: boolean;
  selected: boolean;
}) {
  const { model, runnability, perf, note } = assessment;
  const s = useModels();
  const dl = s.downloads[model.id];
  const downloading = dl?.phase === 'downloading' || dl?.phase === 'verifying';

  const runColor =
    runnability === 'runnable' ? colors.accent : runnability === 'tight' ? colors.warn : colors.danger;

  const onDelete = () => {
    Alert.alert('Delete model', `Remove ${model.name} and free ${formatBytes(model.sizeBytes)}?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => s.remove(model.id) },
    ]);
  };

  return (
    <View style={[styles.card, selected && { borderColor: colors.accent }]}>
      <View style={styles.cardHead}>
        <Text style={styles.modelName}>{model.name}</Text>
        {recommended && <Text style={styles.recBadge}>Recommended</Text>}
      </View>
      <Text style={styles.blurb}>{model.blurb}</Text>

      <View style={styles.metaRow}>
        <Meta label="Size" value={formatBytes(model.sizeBytes)} />
        <Meta label="RAM needed" value={formatMb(estimatedModelRamMb(model))} />
        <Meta label="Params" value={model.parameters} />
        <Meta label="Quant" value={model.quant} />
      </View>

      <View style={styles.statusRow}>
        <View style={[styles.dot, { backgroundColor: runColor }]} />
        <Text style={[styles.statusText, { color: runColor }]}>
          {runnability === 'runnable' ? 'Runs well' : runnability === 'tight' ? 'May be tight' : 'Not supported'} · {perf}
        </Text>
      </View>
      <Text style={styles.note}>{note}</Text>

      {downloading && dl && (
        <View style={styles.progressWrap}>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${Math.round(dl.fraction * 100)}%` }]} />
          </View>
          <Text style={styles.progressText}>
            {dl.phase === 'verifying'
              ? 'Verifying…'
              : `${Math.round(dl.fraction * 100)}% · ${formatBytes(dl.receivedBytes)} / ${formatBytes(dl.totalBytes)}`}
          </Text>
        </View>
      )}
      {dl?.phase === 'error' && <Text style={styles.errText}>Download failed: {dl.error}</Text>}

      <View style={styles.actions}>
        {installed ? (
          <>
            {selected ? (
              <Pressable style={[styles.btn, styles.btnGhost]} onPress={() => s.activate(model.id)}>
                <Text style={styles.btnGhostText}>Load into memory</Text>
              </Pressable>
            ) : (
              <Pressable style={[styles.btn, styles.btnPrimary]} onPress={() => s.select(model.id)}>
                <Text style={styles.btnPrimaryText}>Use this model</Text>
              </Pressable>
            )}
            <Pressable style={[styles.btn, styles.btnDanger]} onPress={onDelete}>
              <Text style={styles.btnDangerText}>Delete</Text>
            </Pressable>
          </>
        ) : downloading ? (
          <Pressable style={[styles.btn, styles.btnDanger]} onPress={() => s.cancel(model.id)}>
            <Text style={styles.btnDangerText}>Cancel</Text>
          </Pressable>
        ) : (
          <Pressable
            style={[styles.btn, styles.btnPrimary, runnability === 'unsupported' && styles.btnDisabled]}
            onPress={() => {
              if (runnability === 'unsupported') {
                Alert.alert(
                  'May not run',
                  "This model likely exceeds your device's memory. Download anyway?",
                  [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Download', onPress: () => s.startDownload(model.id) },
                  ],
                );
              } else {
                s.startDownload(model.id);
              }
            }}
          >
            <Text style={styles.btnPrimaryText}>Download</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.meta}>
      <Text style={styles.metaValue}>{value}</Text>
      <Text style={styles.metaLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  title: { color: colors.text, fontSize: font.h1, fontWeight: '800' },
  subtitle: { color: colors.textDim, fontSize: font.small, marginBottom: spacing.lg, lineHeight: 19 },
  deviceCard: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  deviceTitle: { color: colors.text, fontWeight: '700', fontSize: font.body },
  deviceLine: { color: colors.textDim, fontSize: font.small, marginTop: 2 },
  deviceWarn: { color: colors.warn, fontSize: font.small, marginTop: spacing.sm, lineHeight: 18 },
  banner: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    backgroundColor: colors.surface,
  },
  bannerText: { color: colors.text, fontSize: font.small },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  modelName: { color: colors.text, fontSize: font.h3, fontWeight: '700', flexShrink: 1 },
  recBadge: {
    color: '#06240F',
    backgroundColor: colors.accent,
    fontSize: font.tiny,
    fontWeight: '800',
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  blurb: { color: colors.textDim, fontSize: font.small, marginTop: spacing.xs, lineHeight: 18 },
  metaRow: { flexDirection: 'row', gap: spacing.md, marginTop: spacing.md, flexWrap: 'wrap' },
  meta: {},
  metaValue: { color: colors.text, fontWeight: '700', fontSize: font.small },
  metaLabel: { color: colors.textFaint, fontSize: font.tiny },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: spacing.md },
  dot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { fontSize: font.small, fontWeight: '600' },
  note: { color: colors.textFaint, fontSize: font.tiny, marginTop: 2, lineHeight: 16 },
  progressWrap: { marginTop: spacing.md },
  progressTrack: {
    height: 8,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  progressFill: { height: 8, backgroundColor: colors.accent },
  progressText: { color: colors.textDim, fontSize: font.tiny, marginTop: spacing.xs },
  errText: { color: colors.danger, fontSize: font.small, marginTop: spacing.sm },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  btn: { borderRadius: radius.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  btnPrimary: { backgroundColor: colors.accent },
  btnPrimaryText: { color: '#06240F', fontWeight: '800' },
  btnGhost: { backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.border },
  btnGhostText: { color: colors.text, fontWeight: '700' },
  btnDanger: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.danger },
  btnDangerText: { color: colors.danger, fontWeight: '700' },
  btnDisabled: { opacity: 0.5 },
  storage: { color: colors.textDim, fontSize: font.small, marginTop: spacing.sm },
  footnote: { color: colors.textFaint, fontSize: font.tiny, marginTop: spacing.sm, lineHeight: 16 },
});
