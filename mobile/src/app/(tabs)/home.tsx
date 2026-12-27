import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Action, Card, Heading, IconBox, label, Metric, number, NutritionTargets, ProfilePage, Row, Section, font, s } from '../../components/Dashboard';
import { colors } from '../../theme/tokens';

export default function HomeScreen() {
  const router = useRouter();
  return <ProfilePage>{profile => {
    const firstName = profile.name.trim().split(/\s+/)[0] || 'Atlet';
    const date = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' });
    return <>
      <View style={s.section}>
        <Text style={styles.logo}>VIGORA<Text style={{ color: colors.tealText }}>.</Text></Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Buka profil dan pengaturan" onPress={() => router.push('/profile-settings')} style={styles.avatar}><Text style={styles.avatarText}>{firstName[0]?.toUpperCase()}</Text></Pressable>
      </View>
      <Heading title={`Halo, ${firstName}!`} description={date} />
      <Card tint>
        <View style={s.section}><View style={{ flex: 1, gap: 5 }}><Text style={styles.eyebrow}>TARGET FITNESS</Text><Text style={s.sectionTitle}>{label(profile.goal)}</Text></View><IconBox name="target" /></View>
        <View style={s.divider} />
        <View style={{ gap: 4 }}><Text style={s.secondary}>Program latihan</Text><Text style={styles.program}>{label(profile.workout_program)}</Text><Text style={s.secondary}>{number(profile.workout_days)} hari/minggu · {label(profile.equipment)}</Text></View>
        <Action text="Buka workout" icon="workout" onPress={() => router.navigate('/workout')} />
      </Card>
      <Section title="Target nutrisi" action="Detail" onPress={() => router.navigate('/nutrition')} />
      <NutritionTargets profile={profile} />
      <Section title="Data tubuh awal" action="Progress" onPress={() => router.navigate('/progress')} />
      <Card><View style={s.metricsRow}><Metric caption="Berat badan" value={number(profile.weight_kg)} unit="kg" /><Metric caption="Tinggi badan" value={number(profile.height_cm)} unit="cm" /></View></Card>
      <Section title="Akses cepat" />
      <Card><Row icon="coach" title="AI Personal Trainer" onPress={() => router.navigate('/ai-coach')} /><View style={s.divider} /><Row icon="nutrition" title="Nutrition Tracker" onPress={() => router.navigate('/nutrition')} /></Card>
    </>;
  }}</ProfilePage>;
}

const styles = StyleSheet.create({
  logo: { fontFamily: font.heavy, fontSize: 22, letterSpacing: 2, color: colors.ink },
  avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: colors.tint, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: font.heavy, fontSize: 17, color: colors.tealText },
  eyebrow: { fontFamily: font.bold, fontSize: 10, letterSpacing: 1.2, color: colors.tealText },
  program: { fontFamily: font.heavy, fontSize: 23, color: colors.ink, letterSpacing: -0.5 },
});
