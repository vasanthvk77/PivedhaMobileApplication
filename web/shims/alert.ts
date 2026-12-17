type Button = { text?: string; style?: 'default' | 'cancel' | 'destructive'; onPress?: () => void };

function show(title: string, message = '', buttons: Button[] = [{ text: 'OK' }]) {
  const before = document.activeElement as HTMLElement | null;
  const box = document.createElement('dialog');
  box.setAttribute('aria-label', title);
  box.style.cssText = "border:0;border-radius:20px;padding:24px;width:min(340px,calc(100vw - 48px));box-sizing:border-box;color:#0F172A;box-shadow:0 20px 60px rgba(13,27,94,.35);font-family:'GoogleSans-Regular',sans-serif";
  const h = document.createElement('div');
  h.textContent = title;
  h.style.cssText = "font:19px/1.35 'GoogleSans-Bold',sans-serif";
  const p = document.createElement('div');
  p.textContent = message;
  p.style.cssText = 'font-size:15px;line-height:1.5;color:#5C607F;margin:8px 0 20px';
  const row = document.createElement('div');
  row.style.cssText = 'display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap';
  let done = false;
  const close = (b?: Button) => {
    if (done) return;
    done = true;
    box.classList.add('closing');
    setTimeout(() => { box.close(); box.remove(); before?.focus?.(); b?.onPress?.(); }, 160);
  };
  for (const b of buttons) {
    const el = document.createElement('button');
    const quiet = b.style === 'cancel';
    el.textContent = b.text || 'OK';
    el.style.cssText = `border:0;border-radius:12px;padding:12px 18px;cursor:pointer;font:15px 'GoogleSans-SemiBold',sans-serif;background:${quiet ? '#EEF2FF' : b.style === 'destructive' ? '#C62F2F' : '#1A237E'};color:${quiet ? '#1A237E' : '#fff'}`;
    el.onclick = () => close(b);
    row.append(el);
  }
  box.append(h, p, row);
  box.addEventListener('cancel', e => { e.preventDefault(); close(buttons.find(b => b.style === 'cancel')); }); // Esc
  document.body.append(box);
  box.showModal();
}
export const Alert = { alert: show };
