import { Text } from 'react-native';
import { Card, Heading, NutritionTargets, ProfilePage, Row, Section, s } from '../../components/Dashboard';

export default function NutritionScreen() {
  return <ProfilePage>{profile => <>
    <Heading title="Nutrition" description="Target energi dan makronutrien" />
    <NutritionTargets profile={profile} />
    <Section title="Jurnal makanan" />
    <Card><Row icon="nutrition" title="Pencatatan makanan" detail="Belum tersedia. Jurnal dan perhitungan asupan akan dikembangkan pada tahap berikutnya." /><Text style={s.secondary}>Angka di atas adalah target profil, bukan asupan yang telah dikonsumsi.</Text></Card>
  </>}</ProfilePage>;
}
