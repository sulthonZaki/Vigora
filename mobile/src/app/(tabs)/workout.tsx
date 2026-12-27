import { Text } from 'react-native';
import { Card, Heading, IconBox, label, number, ProfilePage, Row, Section, s } from '../../components/Dashboard';

export default function WorkoutScreen() {
  return <ProfilePage>{profile => <>
    <Heading title="Workout" description="Program dan latihan mingguan" />
    <Card tint><IconBox name="workout" /><Text style={s.sectionTitle}>{label(profile.workout_program)}</Text><Text style={s.secondary}>{number(profile.workout_days)} hari per minggu · {label(profile.equipment)}</Text></Card>
    <Section title="Workout Planner" />
    <Card><Row icon="calendar" title="Jadwal latihan" detail="Belum tersedia. Jadwal dan sesi latihan akan dibuat pada tahap berikutnya." /></Card>
    <Section title="Exercise Library" />
    <Card><Row icon="book" title="Kumpulan gerakan" detail="Katalog gerakan dan panduan belum ditambahkan." /></Card>
  </>}</ProfilePage>;
}
