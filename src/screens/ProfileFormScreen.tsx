import React, { useState } from 'react';
import { Alert, Image, Pressable, View } from 'react-native';
import { launchImageLibrary } from 'react-native-image-picker';
import { Camera, Check } from 'lucide-react-native';
import { Bone, Btn, Field, Header, Screen, Txt, s, KeyboardSafe } from '../components/ui';
import { apiGet, apiPost, errorText } from '../lib/api';
import { fileUrl } from '../config';
import { useLoad } from '../lib/useLoad';
import { useNav } from '../navigation/types';
import { useSession } from '../store/session';
import { toast } from '../store/toast';
import { colors, radius, size, space } from '../theme';

type Standard = { identifier: string; shortDescription?: string };

function ProfileForm({ first, onSaved }: { first: boolean; onSaved: () => void }) {
  const { user, loadUser } = useSession();
  const [f, setF] = useState({
    firstName: user?.firstName || '', lastName: user?.lastName || '', email: user?.email || '', phone: user?.phone || '',
    standard: user?.standard || '', schoolInformation: user?.schoolInformation || '',
  });
  const [photo, setPhoto] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const standards = useLoad<Standard[]>(async () => {
    const r = await apiGet('/api/standardApi/get');
    return Array.isArray(r) ? r : r?.standardDtos || r?.data || [];
  });

  const set = (k: keyof typeof f) => (v: string) => { setF(x => ({ ...x, [k]: v })); setErrors(e => ({ ...e, [k]: '' })); };

  const pickPhoto = async () => {
    const r = await launchImageLibrary({ mediaType: 'photo', includeBase64: true, maxWidth: 800, maxHeight: 800, quality: 0.8 });
    const a = r.assets?.[0];
    if (r.errorCode) toast.error('Your photos could not be opened.');
    else if (a?.base64) setPhoto(`data:${a.type || 'image/jpeg'};base64,${a.base64}`);
  };

  const save = async () => {
    setBusy(true);
    try {
      const body: Record<string, unknown> = { firstName: f.firstName.trim(), lastName: f.lastName.trim(), standard: f.standard, identifier: user?.identifier };
      if (first) Object.assign(body, { email: f.email.trim(), phone: f.phone, userType: 'Student' });
      if (f.schoolInformation.trim()) body.schoolInformation = f.schoolInformation.trim();
      if (photo) body.profilePhoto = photo;
      const r = await apiPost('/saveStudent', body);
      if (!r?.success) throw new Error(r?.message || 'Your details could not be saved.');
      await loadUser().catch(() => {});
      toast.success(first ? 'Welcome to PiVedha!' : 'Profile saved');
      onSaved();
    } catch (e) { toast.error(errorText(e)); } finally { setBusy(false); }
  };

  const submit = () => {
    const e: Record<string, string> = {};
    if (!f.firstName.trim()) e.firstName = 'Enter your first name';
    if (!f.lastName.trim()) e.lastName = 'Enter your last name';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = 'Enter a valid email address';
    if (f.phone.replace(/\D/g, '').length !== 10) e.phone = 'Enter a 10-digit phone number';
    if (!f.standard) e.standard = 'Choose your class';
    setErrors(e);
    if (Object.keys(e).length) return;
    if (!first && f.standard !== user?.standard) {
      Alert.alert('Change your class?', 'Your notes, papers and tests will switch to the new class.', [{ text: 'Keep my class', style: 'cancel' }, { text: 'Change class', onPress: save }]);
    } else save();
  };

  const uri = photo || fileUrl(user?.profilePhoto);
  return (
    <>
      <Pressable onPress={pickPhoto} accessibilityRole="button" accessibilityLabel="Choose a profile photo" style={{ alignSelf: 'center', marginBottom: space.lg }}>
        <View style={{ width: size.avatarXl, height: size.avatarXl, borderRadius: radius.pill, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
          {uri ? <Image source={{ uri }} style={{ width: size.avatarXl, height: size.avatarXl }} /> : <Txt v="display" color={colors.primary}>{(f.firstName[0] || 'π').toUpperCase()}</Txt>}
        </View>
        <View style={{ position: 'absolute', right: -2, bottom: -2, width: size.marker, height: size.marker, borderRadius: radius.pill, backgroundColor: colors.amber, borderWidth: 2, borderColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
          <Camera size={size.iconSm} color={colors.white} />
        </View>
      </Pressable>
      <View style={{ flexDirection: 'row', gap: space.md }}>
        <View style={{ flex: 1, minWidth: 0 }}><Field label="First name" value={f.firstName} onChangeText={set('firstName')} error={errors.firstName} autoComplete="given-name" /></View>
        <View style={{ flex: 1, minWidth: 0 }}><Field label="Last name" value={f.lastName} onChangeText={set('lastName')} error={errors.lastName} autoComplete="family-name" /></View>
      </View>
      <Field label="Email" value={f.email} onChangeText={set('email')} error={errors.email} editable={first && !user?.email} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
      <Field label="Phone" value={f.phone} onChangeText={set('phone')} error={errors.phone} editable={first && !user?.phone} keyboardType="number-pad" maxLength={10} />
      <Txt v="label" style={{ marginBottom: space.xs }}>Class</Txt>
      {standards.loading ? <Bone h={size.controlSmall} r={radius.md} /> : standards.error ? (
        <Btn kind="soft" small title="Classes didn't load. Try again" onPress={standards.retry} />
      ) : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {(standards.data || []).map(x => {
            const on = x.identifier === f.standard;
            return (
              <Pressable key={x.identifier} onPress={() => set('standard')(x.identifier)} accessibilityRole="radio" accessibilityState={{ checked: on }} style={[s.chip, s.row, { gap: space.sm, minHeight: size.controlSmall }, on && s.chipOn]}>
                {on && <Check size={size.iconSm} color={colors.white} />}
                <Txt v="label" color={on ? colors.white : colors.ink}>{x.shortDescription || x.identifier}</Txt>
              </Pressable>
            );
          })}
        </View>
      )}
      {!!errors.standard && <Txt v="small" color={colors.danger} style={{ marginTop: space.xs }}>{errors.standard}</Txt>}
      <View style={{ height: space.lg }} />
      <Field label="School (optional)" value={f.schoolInformation} onChangeText={set('schoolInformation')} />
      <Btn title={first ? 'Start learning' : 'Save changes'} loading={busy} onPress={submit} />
    </>
  );
}


export function CompleteProfileScreen() {
  const signOut = useSession(x => x.signOut);
  return (
    <KeyboardSafe>
      <Screen>
        <Txt v="display" style={{ marginTop: space.lg }}>Set up your profile</Txt>
        <Txt v="note" color={colors.muted} style={{ marginTop: space.xs, marginBottom: space.xl }}>Your class decides which notes, papers and tests you see.</Txt>
        <ProfileForm first onSaved={() => {}} />
        <Btn kind="ghost" title="Use a different number" onPress={() => signOut()} style={{ marginTop: space.xs }} />
      </Screen>
    </KeyboardSafe>
  );
}
export function EditProfileScreen() {
  const nav = useNav();
  return <KeyboardSafe><Screen header={<Header title="Edit profile" />}><ProfileForm first={false} onSaved={() => nav.goBack()} /></Screen></KeyboardSafe>;
}
