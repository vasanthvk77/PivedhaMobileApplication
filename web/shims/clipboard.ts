export default { setString: (t: string) => { navigator.clipboard.writeText(t).catch(() => {}); } };
