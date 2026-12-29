p = 'assets/app.js'
s = open(p).read()

# ---------- 1) notification store + helper (before the reminders section) ----------
anchor = "/* ---------- reminders + saved matches ---------- */"
add = '''/* ---------- notifications ---------- */
const NOTIF = { list: JSON.parse(localStorage.getItem('ck_notifs') || '[]') };
const saveNotifs = () => localStorage.setItem('ck_notifs', JSON.stringify(NOTIF.list.slice(0, 60)));
const notifPref = (k) => localStorage.getItem('ck_np_' + k) !== '0';
function pushNotif(kind, title, body, href) {
  if (!notifPref(kind)) return;
  const rec = { id: 'n' + Date.now() + Math.random().toString(36).slice(2, 6), t: Date.now(), kind, title, body, href: href || '', read: false };
  NOTIF.list.unshift(rec);
  saveNotifs();
  toast(title);
  if (S.notify && 'Notification' in window && Notification.permission === 'granted') {
    try { new Notification(title, { body, icon: 'assets/icon-192.png' }); } catch { }
  }
  paintNotifBadge();
}
function notifUnread() { return NOTIF.list.filter((n) => !n.read).length; }
function paintNotifBadge() {
  const b = $('#notifBadge');
  if (!b) return;
  const n = notifUnread();
  b.textContent = n ? arNum(n > 9 ? '9+' : n) : '';
  b.hidden = !n;
}

'''
assert anchor in s
s = s.replace(anchor, add + anchor, 1)

# ---------- 2) goal + kickoff events go through the inbox ----------
old = """      if (now >= fireAt && now < fireAt + 10 * 60000) {
        r.fired = true; changed = true;
        notifyGoal(`⏰ ${r.home} × ${r.away}`, `الماتش بعد ${r.lead || 15} دقيقة — ${fmtTime(r.kick)}`);
      }"""
new = """      if (now >= fireAt && now < fireAt + 10 * 60000) {
        r.fired = true; changed = true;
        pushNotif('kickoff', `⏰ ${r.home} × ${r.away}`, `الماتش بعد ${arNum(r.lead || 15)} دقيقة — ${fmtTime(r.kick)}`, `#/match/${r.slug}/${r.id}`);
      }"""
assert old in s
s = s.replace(old, new)

old2 = """          notifyGoal(`⚽ هدف في ماتش ${teamAr(fav.team?.displayName || '')}`,
            `${teamAr(fav.team?.displayName || '')} ${fav.score} - ${other?.score} ${teamAr(other?.team?.displayName || '')}`);"""
new2 = """          pushNotif('goal', `⚽ هدف في ماتش ${teamAr(fav.team?.displayName || '')}`,
            `${teamAr(fav.team?.displayName || '')} ${arNum(fav.score)} - ${arNum(other?.score)} ${teamAr(other?.team?.displayName || '')}`,
            `#/match/${fav.slug || ''}/${e.id}`);"""
assert old2 in s
s = s.replace(old2, new2)

# ---------- 3) notifications screen ----------
anchor2 = "/* ---------- SETTINGS ---------- */"
screen = '''/* ---------- NOTIFICATIONS SCREEN ---------- */
const NOTIF_LABEL = { goal: 'هدف', kickoff: 'تنبيه ماتش', full: 'نهاية ماتش', news: 'خبر' };
route(/^notifs$/, (view) => {
  const list = NOTIF.list;
  view.innerHTML = `<div class="sec-head" style="margin-top:4px"><h2>الإشعارات</h2>
      ${list.length ? '<button class="btn" id="nfClear" style="padding:7px 12px">مسح الكل</button>' : ''}</div>
    <div class="notice" style="margin-bottom:12px">🔔 <span>تنبيهات الأهداف والمواعيد بتوصلك هنا، وبتظهر كإشعار على الموبايل لما تسمح بيه من الإعدادات.</span></div>
    ${list.length ? `<div class="stack">${list.map((n) => `<a class="notif ${n.read ? '' : 'unread'}" href="${esc(n.href || '#/')}">
        <span class="n-ic">${n.kind === 'goal' ? '⚽' : n.kind === 'kickoff' ? '⏰' : n.kind === 'full' ? '🏁' : '📰'}</span>
        <span class="n-body"><b>${esc(n.title)}</b><span>${esc(n.body)}</span><i>${esc(relTime(new Date(n.t).toISOString()))}</i></span>
      </a>`).join('')}</div>`
      : emptyBox('🔔', 'مفيش إشعارات لسه', 'أول ما فريقك يسجل أو يبدأ ماتش، هيظهر هنا.')}`;
  const clr = $('#nfClear');
  if (clr) clr.onclick = () => { NOTIF.list = []; saveNotifs(); paintNotifBadge(); go(); };
  NOTIF.list.forEach((n) => { n.read = true; });
  saveNotifs();
  setTimeout(paintNotifBadge, 400);
});

'''
assert anchor2 in s
s = s.replace(anchor2, screen + anchor2, 1)

# ---------- 4) settings toggles ----------
old3 = """    <div class="row"><div class="r-t"><b>المفضلة</b>"""
new3 = """    <div class="row"><div class="r-t"><b>تنبيه قبل الماتش</b><span>من صفحة أي ماتش أو من التقويم</span></div><a class="btn" href="#/calendar">التقويم</a></div>
    <div class="row"><div class="r-t"><b>إشعارات الأهداف</b><span>لما فريق من المفضلة يسجل</span></div>
      <div class="switch ${notifPref('goal') ? 'on' : ''}" id="npGoal"><i></i></div></div>
    <div class="row"><div class="r-t"><b>إشعارات الماتشات</b><span>قبل بداية الماتش اللي ظبطتله تنبيه</span></div>
      <div class="switch ${notifPref('kickoff') ? 'on' : ''}" id="npKick"><i></i></div></div>
    <div class="row"><div class="r-t"><b>المفضلة</b>"""
assert old3 in s
s = s.replace(old3, new3)

old4 = """  $('#swTheme').onclick = () => {"""
new4 = """  const flip = (key, el) => {
    const cur = notifPref(key);
    localStorage.setItem('ck_np_' + key, cur ? '0' : '1');
    el.classList.toggle('on', !cur);
    toast(!cur ? 'التنبيهات اتفعلت' : 'التنبيهات اتقفلت');
  };
  $('#npGoal').onclick = (e) => flip('goal', e.currentTarget);
  $('#npKick').onclick = (e) => flip('kickoff', e.currentTarget);
  $('#swTheme').onclick = () => {"""
assert old4 in s
s = s.replace(old4, new4)

# ---------- 5) topbar bell + boot badge ----------
old5 = """  <button class="icon-btn" id="btnSearch" aria-label="بحث">"""
new5 = """  <button class="icon-btn" id="btnNotifs" aria-label="الإشعارات" style="position:relative">
      <svg viewBox="0 0 24 24"><path d="M18 15.5V11a6 6 0 10-12 0v4.5L4.5 18h15z"/><path d="M9.8 20.5a2.3 2.3 0 004.4 0"/></svg>
      <i class="nbadge" id="notifBadge" hidden></i>
    </button>
    <button class="icon-btn" id="btnSearch" aria-label="بحث">"""
assert old5 in s
s = s.replace(old5, new5)

old6 = """$('#btnSearch').onclick = () => { location.hash = '#/search'; };"""
new6 = """$('#btnSearch').onclick = () => { location.hash = '#/search'; };
$('#btnNotifs').onclick = () => { location.hash = '#/notifs'; };"""
assert old6 in s
s = s.replace(old6, new6)

old7 = """  setInterval(checkReminders, 30000);
  checkReminders();"""
new7 = """  setInterval(checkReminders, 30000);
  checkReminders();
  paintNotifBadge();"""
assert old7 in s
s = s.replace(old7, new7)

open(p, 'w').write(s)
print('notifications wired')
