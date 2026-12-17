import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StatusBar, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GoogleIcon } from '../components/GoogleIcon';
import { Logo } from '../components/Logo';
import { Btn, KeyboardSafe, Txt, s, useKeyboardOpen } from '../components/ui';
import { errorText } from '../lib/api';
import { googleSignIn } from '../lib/google';
import { requestOtp, useSession, verifyOtp } from '../store/session';
import { colors, font, radius, size, space, text } from '../theme';

export function LoginScreen() {
  const inset = useSafeAreaInsets();
  const typing = useKeyboardOpen();
  const signIn = useSession(x => x.signIn);
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [googleError, setGoogleError] = useState('');
  const [googleBusy, setGoogleBusy] = useState(false);
  const [wait, setWait] = useState(0);
  const otpInput = useRef<React.ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const send = async () => {
    if (phone.length !== 10) { setError('Enter your 10-digit phone number.'); return; }
    setBusy(true); setError('');
    try {
      const r = await requestOtp(phone);
      if (r?.success !== true) throw new Error(r?.message || 'We could not send the code. Please try again.');
      setStep('otp'); setOtp(''); setWait(30);
      setTimeout(() => otpInput.current?.focus(), 250);
    } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };

  const withGoogle = async () => {
    setGoogleBusy(true); setError(''); setGoogleError('');
    try {
      const r = await googleSignIn();
      if (r) await signIn(r.token, r.username);
    } catch (e) { setGoogleError(errorText(e)); } finally { setGoogleBusy(false); }
  };

  const verify = async (code: string) => {
    if (code.length !== 6) { setError('Enter all 6 digits of the code.'); return; }
    setBusy(true); setError('');
    try {
      const r = await verifyOtp(phone, code);
      const u = r?.userDtoList?.[0];
      if (r?.success === false || !u?.token) throw new Error(r?.message || 'That code is not right. Check it and try again.');
      await signIn(u.token, u.username);
    } catch (e) { setOtp(''); setError(errorText(e)); setBusy(false); }
  };

  return (
    <KeyboardSafe style={{ backgroundColor: colors.primary }}>
      <StatusBar barStyle="light-content" />
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1 }} bounces={false}>
        <View style={[st.top, { paddingTop: inset.top + (typing ? space.xl : space.xxxl) }, typing && { paddingBottom: space.xl }]}>
          <Logo size={56} />
          {!typing && <>
            <Txt v="display" color={colors.white} style={{ textAlign: 'center', marginTop: space.xl }}>Your syllabus, one chapter at a time</Txt>
            <Txt v="note" color={colors.sky} style={{ textAlign: 'center', marginTop: space.sm }}>Notes, e-books, past papers and tests for CBSE</Txt>
          </>}
        </View>
        <View style={[st.panel, { paddingBottom: (typing ? 0 : inset.bottom) + space.xl }]}>
          {step === 'phone' ? (
            <>
              <Txt v="title">Sign in or create an account</Txt>
              <Txt v="note" color={colors.muted} style={{ marginTop: space.xs, marginBottom: space.lg }}>We'll text you a 6-digit code.</Txt>
              <View style={[st.phone, !!error && { borderColor: colors.danger }]}>
                <Txt v="label" color={colors.muted} style={{ fontSize: text.body }}>+91</Txt>
                <TextInput
                  value={phone} onChangeText={t => { setPhone(t.replace(/\D/g, '').slice(-10)); setError(''); }} onSubmitEditing={send}
                  keyboardType="number-pad" textContentType="telephoneNumber" autoComplete="tel" maxLength={14} placeholder="Phone number" placeholderTextColor={colors.faint}
                  accessibilityLabel="Phone number" style={st.phoneInput} testID="phone"
                />
              </View>
            </>
          ) : (
            <>
              <Txt v="title">Enter the code</Txt>
              <View style={[s.row, { marginTop: space.xs, marginBottom: space.lg, flexWrap: 'wrap', columnGap: space.sm }]}>
                <Txt v="note" color={colors.muted}>Sent to +91 {phone}</Txt>
                <Pressable hitSlop={12} disabled={busy} accessibilityRole="button" onPress={() => { setStep('phone'); setError(''); }}><Txt v="label" color={colors.primary}>Change</Txt></Pressable>
              </View>
              {/* one real input under six boxes, so paste and SMS autofill work */}
              <Pressable onPress={() => otpInput.current?.focus()} style={{ flexDirection: 'row', gap: space.sm }}>
                {Array.from({ length: 6 }, (_, i) => (
                  <View key={i} style={[st.digit, i === otp.length && { borderColor: colors.primary }, !!error && { borderColor: colors.danger }]}>
                    <Txt v="title" allowFontScaling={false}>{otp[i] || ''}</Txt>
                  </View>
                ))}
                <TextInput
                  ref={otpInput} value={otp} maxLength={6} caretHidden keyboardType="number-pad" textContentType="oneTimeCode" autoComplete="sms-otp" accessibilityLabel="6-digit code" testID="otp"
                  onChangeText={t => { const c = t.replace(/\D/g, '').slice(0, 6); setOtp(c); setError(''); if (c.length === 6 && !busy) verify(c); }}
                  style={[StyleSheet.absoluteFill, { opacity: 0.02 }]}
                />
              </Pressable>
            </>
          )}
          {!!error && <Txt color={colors.danger} style={{ marginTop: space.md }} accessibilityLiveRegion="polite">{error}</Txt>}
          <Btn title={step === 'phone' ? 'Send code' : 'Verify and continue'} loading={busy} disabled={googleBusy} onPress={step === 'phone' ? send : () => verify(otp)} style={{ marginTop: space.lg }} />
          {step === 'phone' && (
            <>
              <View style={[s.row, { gap: space.md, marginVertical: space.lg }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                <View style={st.line} /><Txt v="small" color={colors.muted}>or</Txt><View style={st.line} />
              </View>
              <Pressable onPress={withGoogle} disabled={busy || googleBusy} accessibilityRole="button" accessibilityLabel="Continue with Google" accessibilityState={{ busy: googleBusy }}
                style={({ pressed }) => [s.btn, st.google, (pressed || busy) && { opacity: 0.6 }]}>
                {googleBusy ? <ActivityIndicator color={colors.primary} /> : <><GoogleIcon /><Txt v="heading">Continue with Google</Txt></>}
              </Pressable>
              {!!googleError && <Txt color={colors.danger} style={{ marginTop: space.md }} accessibilityLiveRegion="polite">{googleError}</Txt>}
            </>
          )}
          {step === 'otp' && (
            <Btn kind="ghost" title={wait > 0 ? `Resend code in ${wait}s` : 'Resend code'} disabled={wait > 0 || busy} onPress={send} style={{ marginTop: space.xs }} />
          )}
        </View>
      </ScrollView>
    </KeyboardSafe>
  );
}

const st = StyleSheet.create({
  top: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.xl, paddingBottom: space.xxl },
  panel: { backgroundColor: colors.white, borderTopLeftRadius: radius.xxl, borderTopRightRadius: radius.xxl, padding: space.lg, paddingTop: space.xl },
  phone: { flexDirection: 'row', alignItems: 'center', gap: space.md, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: space.lg, minHeight: size.control },
  phoneInput: { flex: 1, fontFamily: font.semibold, fontSize: text.body, color: colors.ink, letterSpacing: 1, paddingVertical: space.sm },
  line: { flex: 1, height: 1, backgroundColor: colors.border },
  google: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border },
  digit: { flex: 1, height: size.control, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
});
