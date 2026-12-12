(function () {
  var DAYS = 20, PER_DAY = 2;
  if (window.PLAN_DATA) { var _peek = new URLSearchParams(location.search).get('plan'); var _c = window.PLAN_DATA[_peek]; if (_c && _c.perDay) PER_DAY = _c.perDay; }
  var q = new URLSearchParams(location.search);
  var id = q.get('plan') || 'prep3';
  var DATA = (window.PLAN_DATA || {})[id] || (window.PLAN_DATA || {}).prep3;
  var KEY = 'moza-plan-template.' + (DATA ? DATA.id : id);

  var S = { hours: 5, start: '17:00', bell: false, done: {}, lastBell: '' };
  try { var raw = localStorage.getItem(KEY); if (raw) S = Object.assign(S, JSON.parse(raw)); } catch (e) {}
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  /* ---------- بناء الخطة ---------- */
  function buildPlan() {
    var subs = DATA.subjects, days = [], unitIdx = subs.map(function () { return 0; });
    for (var d = 0; d < DAYS; d++) {
      var slots = [];
      for (var k = 0; k < PER_DAY; k++) {
        var si = (d * PER_DAY + k) % subs.length;
        var sub = subs[si];
        var u = sub.u[unitIdx[si] % sub.u.length];
        unitIdx[si]++;
        slots.push({ si: si, n: sub.n, u: u });
      }
      days.push({ d: d + 1, slots: slots });
    }
    return days;
  }
  var PLAN = buildPlan();

  function partMins() {
    var per = Math.round(S.hours * 60 / PER_DAY); // دقايق لكل مادة
    var s = Math.round(per * 0.6);
    return { per: per, s: s, h: per - s };
  }
  function fmt(m) {
    var h = Math.floor(m / 60), r = m % 60;
    var hs = h === 0 ? '' : (h === 1 ? 'ساعة' : h === 2 ? 'ساعتين' : h + ' ساعات');
    var rs = r === 0 ? '' : (r === 1 ? 'دقيقة' : r === 2 ? 'دقيقتين' : r + ' دقيقة');
    return (hs + ' و' + rs).replace(/^ و/, '').replace(/ و$/, '');
  }
  function key(d, k, p) { return d + '-' + k + '-' + p; }

  /* ---------- الرسم ---------- */
  function renderHead() {
    document.title = DATA.name + ' · خطط MOZA';
    document.getElementById('pname').textContent = DATA.name;
    document.getElementById('psub').textContent = DATA.sub;
    document.getElementById('src').textContent = 'المصدر: ' + DATA.source;
    var fl = document.getElementById('flag');
    if (fl) {
      if (DATA.flag) {
        fl.style.display = 'block';
        var ok = DATA.flag.level === 'مؤكد';
        fl.style.background = ok ? 'rgba(30,201,138,.12)' : 'rgba(255,170,60,.12)';
        fl.style.border = '1px solid ' + (ok ? 'rgba(30,201,138,.45)' : 'rgba(255,170,60,.45)');
        fl.style.color = ok ? '#3ee7a2' : '#ffc06a';
        fl.textContent = 'حالة قائمة المواد: ' + DATA.flag.level + ' — ' + DATA.flag.note;
      } else {
        fl.style.display = 'none';
      }
    }
    var back = document.getElementById('backLink');
    if (Object.keys(window.PLAN_DATA).length > 1) back.style.display = 'inline';
    document.getElementById('start').value = S.start;
    document.querySelectorAll('#hours button').forEach(function (b) {
      b.classList.toggle('on', Number(b.dataset.h) === S.hours);
    });
    document.getElementById('bellBtn').textContent = 'الجرس: ' + (S.bell ? 'شغال' : 'مقفول');
    document.getElementById('bellBtn').classList.toggle('on', S.bell);
  }

  function renderDays() {
    var pm = partMins(), box = document.getElementById('days');
    var today = new Date().getDate();
    box.innerHTML = PLAN.map(function (day) {
      var rows = day.slots.map(function (sl, k) {
        var a = S.done[key(day.d, k, 's')], b = S.done[key(day.d, k, 'h')];
        return '<div class="subj"><div><div class="sn">' + sl.n + '</div><div class="su">' + sl.u + '</div></div>' +
          '<div class="parts">' +
          '<button class="' + (a ? 'done' : '') + '" data-k="' + key(day.d, k, 's') + '">شرح · ' + fmt(pm.s) + '</button>' +
          '<button class="' + (b ? 'done' : '') + '" data-k="' + key(day.d, k, 'h') + '">حل · ' + fmt(pm.h) + '</button>' +
          '</div></div>';
      }).join('');
      return '<div class="card day' + (day.d === today ? ' now' : '') + '"><div class="dh"><b>اليوم ' + day.d + '</b>' +
        '<span>' + S.hours + ' ساعات</span></div>' + rows + '</div>';
    }).join('');
    box.querySelectorAll('button[data-k]').forEach(function (b) {
      b.addEventListener('click', function () {
        var k = b.dataset.k;
        if (S.done[k]) delete S.done[k]; else S.done[k] = 1;
        save(); renderDays(); renderProgress();
      });
    });
  }

  function renderProgress() {
    var total = DAYS * PER_DAY * 2, got = Object.keys(S.done).length;
    document.getElementById('pcount').textContent = got + ' / ' + total;
    document.getElementById('pbar').style.width = (total ? (got * 100 / total) : 0) + '%';
    var today = new Date().getDate();
    document.getElementById('pmap').innerHTML = PLAN.map(function (day) {
      var n = 0;
      for (var k = 0; k < PER_DAY; k++) { if (S.done[key(day.d, k, 's')]) n++; if (S.done[key(day.d, k, 'h')]) n++; }
      var cls = n === 0 ? '' : (n >= PER_DAY * 2 ? 'full' : 'part');
      return '<b class="' + cls + (day.d === today ? ' today' : '') + '">' + day.d + '</b>';
    }).join('');
  }

  /* ---------- الجرس ---------- */
  function startClock() {
    var p = String(S.start || '17:00').split(':').map(Number);
    var n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), n.getDate(), p[0] || 0, p[1] || 0, 0, 0);
  }
  function todayISO() { return new Date().toISOString().slice(0, 10); }
  function showAlarm() {
    var el = document.getElementById('alarm');
    document.getElementById('alarmB').textContent = 'ميعاد المذاكرة الساعة ' + S.start + '. جهزي حاجتك.';
    el.classList.add('show');
    if (S.bell && 'Notification' in window && Notification.permission === 'granted') {
      try { new Notification('⏰ ' + DATA.name + ' بعد ربع ساعة', { body: 'ميعاد المذاكرة الساعة ' + S.start, tag: 'moza-bell' }); } catch (e) {}
    }
  }
  function checkBell() {
    if (!S.bell) return;
    var diff = startClock().getTime() - Date.now();
    if (!(diff > 0 && diff <= 15 * 60000)) return;
    if (S.lastBell === todayISO()) return;
    S.lastBell = todayISO(); save();
    showAlarm();
  }
  document.getElementById('alarmX').addEventListener('click', function () {
    document.getElementById('alarm').classList.remove('show');
  });

  /* ---------- الأحداث ---------- */
  document.getElementById('hours').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    S.hours = Number(b.dataset.h); save(); renderHead(); renderDays(); renderProgress();
  });
  document.getElementById('start').addEventListener('change', function (e) {
    S.start = e.target.value || '17:00'; S.lastBell = ''; save();
  });
  document.getElementById('bellBtn').addEventListener('click', function () {
    if (S.bell) { S.bell = false; save(); renderHead(); return; }
    if ('Notification' in window && Notification.permission === 'default' && Notification.requestPermission) {
      try { Notification.requestPermission(); } catch (e) {}
    }
    S.bell = true; save(); renderHead();
    document.getElementById('bellNote').textContent = 'الجرس شغال — هيرن قبل المذاكرة بربع ساعة وانت فاتحة الصفحة. لو قفلتيها مفيش حاجة بترن.';
  });

  renderHead(); renderDays(); renderProgress();
  checkBell(); setInterval(checkBell, 30000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) checkBell(); });
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }
})();
