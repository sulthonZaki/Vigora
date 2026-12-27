import { View } from 'react-native';
import { Card, Heading, Metric, number, ProfilePage, Row, Section, s } from '../../components/Dashboard';

export default function ProgressScreen() {
  return <ProfilePage>{profile => <>
    <Heading title="Progress" description="Perkembangan kondisi tubuh dan latihan" />
    <Section title="Data saat mengisi profil" />
    <Card><View style={s.metricsRow}><Metric caption="Berat badan" value={number(profile.weight_kg)} unit="kg" /><Metric caption="Tinggi badan" value={number(profile.height_cm)} unit="cm" /></View></Card>
    <Section title="Riwayat perkembangan" />
    <Card><Row icon="scale" title="Tren berat badan" detail="Riwayat pengukuran belum tersedia." /><View style={s.divider} /><Row icon="progress" title="Personal record" detail="Pencatatan beban dan repetisi belum tersedia." /></Card>
  </>}</ProfilePage>;
}
