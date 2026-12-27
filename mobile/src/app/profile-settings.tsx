import { useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { Action, Card, Heading, label, number, ProfilePage, Row, Section, s } from '../components/Dashboard';

export default function ProfileSettingsScreen() {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const logout = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try { await GoogleSignin.signOut(); router.replace('/login'); }
    catch { Alert.alert('Tidak dapat keluar', 'Coba lagi.'); }
    finally { setSigningOut(false); }
  };
  return <ProfilePage>{profile => <>
    <Pressable accessibilityRole="button" hitSlop={8} onPress={() => router.back()}><Text style={s.link}>‹ Kembali</Text></Pressable>
    <Heading title="Profil & Pengaturan" />
    <Card><Row icon="profile" title={profile.name} detail={`${number(profile.height_cm)} cm · ${number(profile.weight_kg)} kg`} /><View style={s.divider} /><Row icon="target" title="Target fitness" detail={label(profile.goal)} /><Row icon="workout" title="Program latihan" detail={label(profile.workout_program)} /></Card>
    <Section title="Pengaturan profil" />
    <Card><Row icon="settings" title="Perbarui profil awal" detail="Buka kembali langkah pengisian profil." onPress={() => router.push('/profile-setup')} /></Card>
    <Action secondary icon="logout" text={signingOut ? 'Keluar...' : 'Keluar dari akun'} onPress={() => { void logout(); }} />
  </>}</ProfilePage>;
}
