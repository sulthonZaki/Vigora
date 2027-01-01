import { Text } from 'react-native';
import { Card, Heading, IconBox, label, ProfilePage, Row, useDashboardStyles } from '../../components/Dashboard';

export default function CoachScreen() {
  const s=useDashboardStyles();

  return <ProfilePage>{profile => <>
    <Heading title="AI Coach" description="Personal trainer Vigora" />
    <Card tint><IconBox name="coach" size={54} /><Text style={s.sectionTitle}>AI Coach belum terhubung</Text><Text style={s.secondary}>Chatbot akan digunakan untuk membantu memahami progres, merencanakan latihan, dan memberikan panduan nutrisi berdasarkan data profil serta riwayat latihan.</Text></Card>
    <Card><Row icon="target" title="Target fitness" detail={label(profile.goal)} /><Row icon="workout" title="Program" detail={label(profile.workout_program)} /></Card>
  </>}</ProfilePage>;
}
