import { useCallback, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { currentAccount } from '../stores/session';
import { useFocusEffect, useRouter } from 'expo-router';
import { getProfile } from '../data/profile';
import { useColors, themedStyles } from '../theme/tokens';
import { VigoraIcon, type IconName } from './VigoraIcon';

export type DashboardProfile = NonNullable<Awaited<ReturnType<typeof getProfile>>>;
export const font = { regular: 'PlusJakartaSans_500Medium', bold: 'PlusJakartaSans_700Bold', heavy: 'PlusJakartaSans_800ExtraBold' };
export const number = (value: number | null | undefined) => value == null ? '—' : new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 }).format(value);
export const labels: Record<string, string> = { beginner: 'Pemula', intermediate: 'Menengah', advanced: 'Mahir', maintain_weight: 'Menjaga berat badan', strength: 'Meningkatkan kekuatan', build_muscle: 'Membangun otot', lose_weight: 'Mengelola berat badan', stay_fit: 'Menjaga kebugaran', ppl: 'Push Pull Legs', upper_lower: 'Upper / Lower', full_body: 'Full Body', custom: 'Program kustom', gym: 'Gym', home: 'Rumah', both: 'Gym & rumah' };
export function label(value: string | null | undefined) { return value ? labels[value] ?? value : 'Belum ditetapkan'; }

export function useDashboardProfile() {
  const router = useRouter();
  const [profile, setProfile] = useState<DashboardProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  useFocusEffect(useCallback(() => {
    let active = true;
    setLoading(true);
    setError('');
    async function load() {
      try {
        const user = currentAccount();
        if (!user) {
          if (active) router.replace('/login');
          return;
        }
        const next = await getProfile(user.id);
        if (!active) return;
        if (!next) { router.replace('/profile-setup'); return; }
        if (!next.goal) { router.replace('/goal'); return; }
        if (!next.workout_program) { router.replace('/workout-preferences'); return; }
        if (next.calorie_target == null) { router.replace('/nutrition-target'); return; }
        setProfile(next);
        setLoading(false);
      } catch {
        if (active) { setProfile(null); setError('Data profil belum berhasil dibaca. Coba lagi.'); setLoading(false); }
      }
    }
    void load();
    return () => { active = false; };
  }, [router, retryCount]));

  return { profile, loading, error, retry: () => setRetryCount(n => n + 1) };
}

export function DashboardPage({ children }: { children: ReactNode }) {
  const s=useDashboardStyles();

  return <SafeAreaView style={s.page} edges={['top', 'left', 'right']}><ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets style={s.page} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>{children}</ScrollView></SafeAreaView>;
}

export function ProfilePage({ children }: { children: (profile: DashboardProfile) => ReactNode }) {
  const colors=useColors();
  const s=useDashboardStyles();

  const { profile, loading, error, retry } = useDashboardProfile();
  if (loading) return <SafeAreaView style={s.center}><ActivityIndicator color={colors.primary} size="large" /><Text style={s.secondary}>Memuat data Vigora...</Text></SafeAreaView>;
  if (error || !profile) return <SafeAreaView style={s.center}><Text style={s.title}>Tidak dapat memuat data</Text><Text style={s.secondary}>{error || 'Profil belum tersedia.'}</Text><Action text="Coba lagi" onPress={retry} /></SafeAreaView>;
  return <DashboardPage>{children(profile)}</DashboardPage>;
}

export function Card({ children, tint = false }: { children: ReactNode; tint?: boolean }) {
  const s=useDashboardStyles();

  return <View style={[s.card, tint && s.tintCard]}>{children}</View>;
}
export function Heading({ title, description }: { title: string; description?: string }) {
  const s=useDashboardStyles();

  return <View style={{ gap: 5 }}><Text style={s.title}>{title}</Text>{description ? <Text style={s.secondary}>{description}</Text> : null}</View>;
}
export function Section({ title, action, onPress }: { title: string; action?: string; onPress?: () => void }) {
  const s=useDashboardStyles();

  return <View style={s.section}><Text style={s.sectionTitle}>{title}</Text>{action && onPress ? <Pressable accessibilityRole="button" onPress={onPress} style={{minHeight:48,justifyContent:"center"}} hitSlop={4}><Text style={s.link}>{action}</Text></Pressable> : null}</View>;
}
export function Action({ text, onPress, icon, secondary = false }: { text: string; onPress: () => void; icon?: IconName; secondary?: boolean }) {
  const colors=useColors();
  const s=useDashboardStyles();

  return <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [s.button, secondary && s.outlineButton, pressed && { opacity: 0.7 }]}>{icon ? <VigoraIcon name={icon} color={secondary ? colors.ink : colors.onPrimary} size={19} /> : null}<Text style={[s.buttonText, secondary && { color: colors.ink }]}>{text}</Text></Pressable>;
}
export function IconBox({ name, size = 42 }: { name: IconName; size?: number }) {
  const colors=useColors();
  const s=useDashboardStyles();

  return <View style={[s.iconBox, { width: size, height: size }]}><VigoraIcon name={name} color={colors.tealText} size={22} /></View>;
}
export function Row({ icon, title, detail, onPress }: { icon: IconName; title: string; detail?: string; onPress?: () => void }) {
  const colors=useColors();
  const s=useDashboardStyles();

  const content = <><IconBox name={icon} /><View style={{ flex: 1, gap: 3 }}><Text style={s.rowTitle}>{title}</Text>{detail ? <Text style={s.secondary}>{detail}</Text> : null}</View>{onPress ? <VigoraIcon name="chevron" color={colors.textSecondary} size={18} /> : null}</>;
  return onPress ? <Pressable accessibilityRole="button" style={({ pressed }) => [s.row, pressed && { opacity: 0.6 }]} onPress={onPress}>{content}</Pressable> : <View style={s.row}>{content}</View>;
}
export function Metric({ caption, value, unit }: { caption: string; value: string; unit: string }) {
  const s=useDashboardStyles();

  return <View style={s.metric}><Text style={s.secondary}>{caption}</Text><Text style={s.metricValue}>{value}<Text style={s.metricUnit}> {unit}</Text></Text></View>;
}
export function NutritionTargets({ profile }: { profile: DashboardProfile }) {
  const s=useDashboardStyles();

  return <Card><View style={s.section}><View style={{ flex: 1, gap: 5 }}><Text style={s.secondary}>Target energi harian</Text><Text style={s.bigNumber}>{number(profile.calorie_target)}<Text style={s.metricUnit}> kkal</Text></Text></View><IconBox name="nutrition" /></View><View style={s.divider} /><View style={s.metricsRow}><Metric caption="Protein" value={number(profile.protein_target)} unit="g" /><Metric caption="Karbo" value={number(profile.carb_target)} unit="g" /><Metric caption="Lemak" value={number(profile.fat_target)} unit="g" /></View></Card>;
}

export const useDashboardStyles = themedStyles(colors=>StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.canvas },
  content: { padding: 20, paddingBottom: 30, gap: 16 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.canvas, padding: 24, gap: 12 },
  title: { fontFamily: font.heavy, fontSize: 25, color: colors.ink, letterSpacing: -0.7 },
  section: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  sectionTitle: { fontFamily: font.bold, fontSize: 17, letterSpacing: -0.35, color: colors.ink, flexShrink: 1 },
  secondary: { fontFamily: font.regular, fontSize: 13, lineHeight: 20, color: colors.textSecondary },
  link: { fontFamily: font.bold, fontSize: 12, color: colors.tealText },
  card: { backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 16, gap: 14 },
  tintCard: { backgroundColor: colors.tint, borderColor: colors.border },
  button: { minHeight: 48, backgroundColor: colors.primary, borderRadius: 8, justifyContent: 'center', alignItems: 'center', flexDirection: 'row', gap: 9, paddingHorizontal: 12 },
  outlineButton: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  buttonText: { color: colors.onPrimary, fontFamily: font.bold, fontSize: 14 },
  iconBox: { backgroundColor: colors.tint, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 54 },
  rowTitle: { fontFamily: font.bold, color: colors.ink, fontSize: 14 },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  metricsRow: { flexDirection: 'row', gap: 10 },
  metric: { flex: 1, gap: 4 },
  metricValue: { color: colors.ink, fontFamily: font.heavy, fontSize: 20, letterSpacing: -0.5 },
  metricUnit: { fontFamily: font.regular, color: colors.textSecondary, fontSize: 12, letterSpacing: 0 },
  bigNumber: { color: colors.ink, fontFamily: font.heavy, fontSize: 34, letterSpacing: -1.3 },
}));
