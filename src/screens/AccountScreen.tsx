import React from 'react';
import { Alert, Image, Linking, Pressable, StyleSheet, View } from 'react-native';
import { Award, ChevronRight, CreditCard, FileUp, LifeBuoy, LogOut, LucideIcon, Pencil, ScrollText, Shield, Sparkles, Users } from 'lucide-react-native';
import { Card, IconBtn, Pill, Screen, Section, Txt, s } from '../components/ui';
import { WEB_URL, fileUrl } from '../config';
import { classLabel, titleCase } from '../lib/format';
import { useNav } from '../navigation/types';
import { useSession } from '../store/session';
import { colors, radius, size, space, tones, Tone } from '../theme';

type Row = { icon: LucideIcon; title: string; go: () => void; danger?: boolean; tone?: Tone };

export function AccountScreen() {
  const nav = useNav();
  const { user, username, signOut } = useSession();
  const photo = fileUrl(user?.profilePhoto);
  const name = titleCase(`${user?.firstName || ''} ${user?.lastName || ''}`) || 'Student';
  const web = (path: string) => () => { Linking.openURL(WEB_URL + path).catch(() => {}); };
  return (
    <Screen tab>
      <View style={[s.row, { gap: space.lg, marginTop: space.md }]}>
        <View style={st.avatar}>{photo ? <Image source={{ uri: photo }} style={{ width: size.avatarLg, height: size.avatarLg }} /> : <Txt v="display" color={colors.primary}>{name[0]}</Txt>}</View>
        <View style={{ flex: 1, gap: space.xs }}>
          <Txt v="title" numberOfLines={2}>{name}</Txt>
          <Txt v="small" color={colors.muted}>{user?.phone || user?.email || username}</Txt>
          {!!classLabel(user?.standard) && <Pill text={classLabel(user?.standard)} />}
        </View>
        <IconBtn icon={Pencil} label="Edit profile" bg={colors.white} color={colors.primary} onPress={() => nav.navigate('EditProfile')} />
      </View>
      <Group title="Learning" rows={[
        { icon: Award, title: 'Test results', tone: 'amber', go: () => nav.navigate('Results') },
        { icon: FileUp, title: 'Written submissions', tone: 'blue', go: () => nav.navigate('Submissions') },
        { icon: Users, title: 'My classes', tone: 'emerald', go: () => nav.navigate('Classes') },
      ]} />
      <Group title="Plans" rows={[
        { icon: CreditCard, title: 'Plans and subscriptions', tone: 'indigo', go: () => nav.navigate('Plans') },
        { icon: Sparkles, title: 'AI credits', tone: 'purple', go: () => nav.navigate('Plans', { tab: 'credits' }) },
      ]} />
      <Group title="Support" rows={[
        { icon: LifeBuoy, title: 'Help and reports', tone: 'rose', go: () => nav.navigate('Tickets') },
        { icon: Shield, title: 'Privacy policy', tone: 'teal', go: web('/PrivacyPolicy') },
        { icon: ScrollText, title: 'Terms of service', tone: 'slate', go: web('/TermsOfService') },
        { icon: LogOut, title: 'Sign out', danger: true, go: () => Alert.alert('Sign out?', 'You will need a code to sign in again.', [{ text: 'Stay', style: 'cancel' }, { text: 'Sign out', style: 'destructive', onPress: () => signOut() }]) },
      ]} />
    </Screen>
  );
}
const Group = ({ title, rows }: { title: string; rows: Row[] }) => (
  <Section title={title}>
    <Card style={{ paddingVertical: 0, paddingHorizontal: 0, overflow: 'hidden' }}>
      {rows.map(({ icon: Icon, ...r }, i) => (
        <Pressable key={r.title} onPress={r.go} accessibilityRole="button" style={({ pressed }) => [s.row, st.row, i > 0 && { borderTopWidth: 1, borderTopColor: colors.border }, pressed && { backgroundColor: colors.fill }]}>
          <Icon size={size.iconMd} color={r.danger ? colors.danger : tones[r.tone || 'indigo'].fg} />
          <Txt v="label" color={r.danger ? colors.danger : colors.ink} style={{ flex: 1 }}>{r.title}</Txt>
          {!r.danger && <ChevronRight size={size.iconMd} color={colors.faint} />}
        </Pressable>
      ))}
    </Card>
  </Section>
);
const st = StyleSheet.create({
  avatar: { width: size.avatarLg, height: size.avatarLg, borderRadius: radius.pill, backgroundColor: colors.sky, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  row: { gap: space.md, minHeight: size.row, paddingHorizontal: space.lg },
});
