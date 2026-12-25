import { useCallback, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  addFood,
  addWater,
  addWeight,
  latestWeight,
  sumCaloriesToday,
  sumWaterToday,
} from '../../src/db/repositories/health';
import { colors, font, radius, spacing } from '../../src/theme';

export default function TodayScreen() {
  const [water, setWater] = useState(0);
  const [calories, setCalories] = useState(0);
  const [weight, setWeight] = useState<number | null>(null);
  const [foodName, setFoodName] = useState('');
  const [foodKcal, setFoodKcal] = useState('');
  const [weightInput, setWeightInput] = useState('');

  const load = useCallback(async () => {
    const [w, c, lw] = await Promise.all([sumWaterToday(), sumCaloriesToday(), latestWeight()]);
    setWater(w);
    setCalories(c);
    setWeight(lw?.weight_kg ?? null);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const logWater = async (ml: number) => {
    await addWater(ml);
    await load();
  };

  const logFood = async () => {
    const name = foodName.trim();
    if (!name) return;
    const kcal = parseFloat(foodKcal);
    await addFood({ name, meal: null, calories: isNaN(kcal) ? null : kcal, protein_g: null, carbs_g: null, fat_g: null });
    setFoodName('');
    setFoodKcal('');
    await load();
  };

  const logWeight = async () => {
    const kg = parseFloat(weightInput);
    if (isNaN(kg)) {
      Alert.alert('Enter a number', 'Please enter your weight in kg.');
      return;
    }
    await addWeight(kg);
    setWeightInput('');
    await load();
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.brand}>Vitara</Text>
        <Text style={styles.tagline}>Your Health. Your Rhythm.</Text>

        <View style={styles.statsRow}>
          <Stat label="Water today" value={`${(water / 1000).toFixed(2)} L`} />
          <Stat label="Calories today" value={`${Math.round(calories)}`} />
          <Stat label="Weight" value={weight != null ? `${weight} kg` : '—'} />
        </View>

        <Card title="Log water">
          <View style={styles.chipRow}>
            {[250, 500, 750].map((ml) => (
              <Pressable key={ml} style={styles.chip} onPress={() => logWater(ml)}>
                <Text style={styles.chipText}>+{ml} ml</Text>
              </Pressable>
            ))}
          </View>
        </Card>

        <Card title="Log food">
          <TextInput
            style={styles.input}
            placeholder="What did you eat?"
            placeholderTextColor={colors.textFaint}
            value={foodName}
            onChangeText={setFoodName}
          />
          <View style={styles.inlineRow}>
            <TextInput
              style={[styles.input, { flex: 1, marginBottom: 0 }]}
              placeholder="kcal (optional)"
              placeholderTextColor={colors.textFaint}
              keyboardType="numeric"
              value={foodKcal}
              onChangeText={setFoodKcal}
            />
            <Pressable style={styles.primaryBtn} onPress={logFood}>
              <Text style={styles.primaryBtnText}>Add</Text>
            </Pressable>
          </View>
        </Card>

        <Card title="Log weight">
          <View style={styles.inlineRow}>
            <TextInput
              style={[styles.input, { flex: 1, marginBottom: 0 }]}
              placeholder="kg"
              placeholderTextColor={colors.textFaint}
              keyboardType="numeric"
              value={weightInput}
              onChangeText={setWeightInput}
            />
            <Pressable style={styles.primaryBtn} onPress={logWeight}>
              <Text style={styles.primaryBtnText}>Save</Text>
            </Pressable>
          </View>
        </Card>

        <Text style={styles.footnote}>
          Everything you log stays on your device. Ask the Assistant about any of it — it runs
          locally, with no AI bill.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle}>{title}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: spacing.xxl },
  brand: { color: colors.text, fontSize: font.h1, fontWeight: '800' },
  tagline: { color: colors.accent, fontSize: font.small, marginBottom: spacing.lg },
  statsRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg },
  stat: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statValue: { color: colors.text, fontSize: font.h2, fontWeight: '700' },
  statLabel: { color: colors.textDim, fontSize: font.tiny, marginTop: 2 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.md,
  },
  cardTitle: { color: colors.text, fontSize: font.h3, fontWeight: '700', marginBottom: spacing.md },
  chipRow: { flexDirection: 'row', gap: spacing.sm },
  chip: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.pill,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipText: { color: colors.text, fontWeight: '600' },
  input: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.sm,
  },
  inlineRow: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center' },
  primaryBtn: {
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  primaryBtnText: { color: '#06240F', fontWeight: '800' },
  footnote: { color: colors.textFaint, fontSize: font.tiny, marginTop: spacing.md, lineHeight: 16 },
});
