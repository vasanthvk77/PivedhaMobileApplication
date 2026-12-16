import React, { useState } from 'react';
import { Pressable, View } from 'react-native';
import { apiPost, errorText } from '../lib/api';
import { toast } from '../store/toast';
import { colors, space } from '../theme';
import { Btn, Field, Sheet, Txt, s } from './ui';

export const ISSUES: Record<string, string> = { WRONGANSWER: 'Wrong answer', WRONGQUESTION: 'Wrong question', WRONGOPTION: 'Wrong option', OTHERS: 'Something else' };

/** Raises a support ticket about a question of a test. */
export function ReportIssue({ open, onClose, examId, question }: { open: boolean; onClose: () => void; examId: string; question?: string }) {
  const [no, setNo] = useState<string | null>(null);
  const [type, setType] = useState('');
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const questionNo = no ?? question ?? '';

  const send = async () => {
    if (!questionNo.trim()) { setError('Enter the question number.'); return; }
    if (!type) { setError("Choose what's wrong."); return; }
    if (!text.trim()) { setError('Tell us a little more so we can fix it.'); return; }
    setBusy(true); setError('');
    try {
      const r = await apiPost('/api/ticket/create', { questionId: questionNo.trim(), issueType: type, description: text.trim(), examId, ticketStatus: 'OPEN' });
      if (!r?.success) throw new Error(r?.message || 'Your report was not sent.');
      setNo(null); setType(''); setText('');
      onClose();
      toast.success('Report sent. Follow it under Help.');
    } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  };

  return (
    <Sheet open={open} onClose={onClose} title="Report a problem">
      <Field label="Question number" value={questionNo} onChangeText={setNo} keyboardType="number-pad" />
      <Txt v="label" style={{ fontSize: 14, marginBottom: 6 }}>What's wrong?</Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: space.lg }}>
        {Object.entries(ISSUES).map(([k, label]) => (
          <Pressable key={k} onPress={() => setType(k)} accessibilityRole="radio" accessibilityState={{ checked: type === k }} style={[s.chip, type === k && s.chipOn]}>
            <Txt v="label" color={type === k ? colors.white : colors.ink} style={{ fontSize: 14 }}>{label}</Txt>
          </Pressable>
        ))}
      </View>
      <Field label="Details" value={text} onChangeText={setText} multiline maxLength={1000} />
      {!!error && <Txt color={colors.danger} style={{ marginBottom: space.md }}>{error}</Txt>}
      <Btn title="Send report" loading={busy} onPress={send} />
    </Sheet>
  );
}
