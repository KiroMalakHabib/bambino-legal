// Milestone checklist picker (BAM-78): birth date + optional estimated due date -> age and corrected
// age in calendar months -> the latest CDC checklist the baby has reached (younger one when between
// ages). Correct when born more than 3 weeks (21 days) before the due date, i.e. before 37 weeks,
// counted in exact days, until the second birthday (AAP).
(function () {
  const form = document.getElementById('ms-form');
  if (!form) return;
  const D = JSON.parse(document.getElementById('ms-data').textContent);
  const out = document.getElementById('ms-out');
  const ar = D.locale.startsWith('ar');

  // Same day n months later, clamped to the month's last day (Jan 31 + 1 month = Feb 28/29).
  const addMonths = (d, n) => {
    const last = new Date(d.getFullYear(), d.getMonth() + n + 1, 0).getDate();
    return new Date(d.getFullYear(), d.getMonth() + n, Math.min(d.getDate(), last));
  };
  const fullMonths = (from, to) => {
    let n = (to.getFullYear() - from.getFullYear()) * 12 + to.getMonth() - from.getMonth();
    if (addMonths(from, n) > to) n--;
    return Math.max(0, n);
  };
  const days = (from, to) => Math.round((to - from) / 86400000);

  const unit = (n, one, two, few, many) => ar
    ? (n === 1 ? one : n === 2 ? two : n <= 10 ? `${n} ${few}` : `${n} ${many}`)
    : `${n} ${n === 1 ? one : few}`;
  const months = (n) => ar ? unit(n, 'شهر واحد', 'شهران', 'أشهر', 'شهرًا') : unit(n, 'month', '', 'months');
  const weeks = (n) => ar ? unit(n, 'أسبوع واحد', 'أسبوعان', 'أسابيع', 'أسبوعًا') : unit(n, 'week', '', 'weeks');
  const ageText = (from, to) => {
    const m = fullMonths(from, to);
    return m < 2 ? weeks(Math.max(0, Math.floor(days(from, to) / 7))) : months(m);
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    document.querySelectorAll('.ms-age.hl').forEach((s) => s.classList.remove('hl'));
    const v = document.getElementById('ms-dob').value;
    if (!v) { out.innerHTML = `<p class="gp-err">${D.need}</p>`; return; }
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const dob = new Date(v + 'T00:00:00');
    if (dob > today) { out.innerHTML = `<p class="gp-err">${D.future}</p>`; return; }
    const dv = document.getElementById('ms-due').value;
    const due = dv ? new Date(dv + 'T00:00:00') : null;
    const earlyDays = due ? days(dob, due) : 0;
    if (due && (earlyDays < 0 || earlyDays > 140)) { out.innerHTML = `<p class="gp-err">${D.badDue}</p>`; return; }
    const earlyText = () => {
      const w = Math.floor(earlyDays / 7), d = earlyDays % 7;
      const dd = ar ? unit(d, 'يوم واحد', 'يومان', 'أيام', 'يومًا') : unit(d, 'day', '', 'days');
      return w && d ? `${weeks(w)}${ar ? ' و' : ' and '}${dd}` : w ? weeks(w) : dd;
    };
    const correct = earlyDays > 21 && today < addMonths(dob, 24);
    const base = correct ? due : dob;
    const m = base > today ? 0 : fullMonths(base, today);

    let html = `<p>${D.age.replace('{age}', ageText(dob, today))}</p>`;
    if (correct) html += base > today ? `<p>${D.unborn}</p>`
      : `<p>${D.corrected.replace('{early}', earlyText()).replace('{age}', ageText(base, today))}</p>`;
    else if (earlyDays > 0 && today < addMonths(dob, 24)) html += `<p>${D.term.replace('{early}', earlyText())}</p>`;
    const now = D.ages.filter((a) => a <= m).pop();
    const next = D.ages.find((a) => a > m);
    if (now == null) html += `<p>${D.young}</p>`;
    else html += `<p><b>${D.now.replace('{name}', D.names[now])}</b> · <a href="#m${now}">${D.open}</a></p>`;
    if (next != null) html += `<p>${D.next.replace('{name}', D.names[next])}</p>`;
    else if (m >= 30) html += `<p>${D.older}</p>`;
    out.innerHTML = `<div class="ms-res">${html}</div>`;
    if (now != null) document.getElementById('m' + now).classList.add('hl');
  });
})();
