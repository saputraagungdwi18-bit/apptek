/* app.js — sesi, login, kerangka (shell), router hash, bantuan & uji perangkat. Dimuat TERAKHIR. */
(function () {
  const TKA = window.TKA, U = TKA.ui, A = TKA.api, C = TKA.cache, esc = U.esc, I = U.i, $ = U.$;
  const S = (TKA.S = { user: null, boot: null, setting: {}, role: 'siswa' });
  const AUTH = 'tka:auth', PUB = 'tka:pub';
  let cleanup = null, rid = 0, started = false;

  // Tema yang bisa diatur admin (Pengaturan → Tampilan). Bawaan = tampilan semula.
  TKA.TEMA = {
    bawaan: '#1e3a5f',
    hadir: [{ key: 'hero_a', label: 'Header biru: warna awal', def: '#1d4ed8' }, { key: 'hero_b', label: 'Header: warna akhir', def: '#60a5fa' }, { key: 'tombol_a', label: 'Tombol Simpan dan tautan: warna awal', def: '#1d4ed8' }, { key: 'tombol_b', label: 'Tombol Simpan: warna akhir', def: '#3b82f6' }, { key: 'hadir', label: 'Ikon Hadir', def: '#16a34a' }, { key: 'sakit', label: 'Ikon Sakit', def: '#2563eb' }, { key: 'terlambat', label: 'Ikon Terlambat', def: '#f59e0b' }, { key: 'tidak', label: 'Ikon Tidak hadir', def: '#dc2626' }, { key: 'belum', label: 'Ikon Belum diisi', def: '#64748b' }],
    dg: [
      { id: 'soal', label: 'Total soal', ikon: 'quiz', tip: 'Kartu statistik dashboard', tipe: 'stat', def: '#7c3aed' },
      { id: 'paket', label: 'Paket terpublikasi', ikon: 'inventory_2', tip: 'Kartu statistik dashboard', tipe: 'stat', def: '#2563eb' },
      { id: 'berlangsung', label: 'Ujian berlangsung', ikon: 'monitor_heart', tip: 'Kartu statistik dashboard', tipe: 'stat', def: '#059669' },
      { id: 'rata', label: 'Rata-rata skor', ikon: 'trending_up', tip: 'Kartu statistik dashboard', tipe: 'stat', def: '#e11d48' },
      { id: 'buat_jadwal', label: 'Buat jadwal', ikon: 'event', tip: 'Menu ikon dashboard', tipe: 'ikon', def: '#d97706' },
      { id: 'monitoring', label: 'Monitoring', ikon: 'monitor_heart', tip: 'Menu ikon dashboard', tipe: 'ikon', def: '#e11d48' },
      { id: 'pengawasan', label: 'Pengawasan', ikon: 'how_to_reg', tip: 'Menu ikon dashboard (membuka halaman Pengawasan)', tipe: 'ikon', def: '#64748b' },
      { id: 'laporan', label: 'Laporan', ikon: 'description', tip: 'Menu ikon dashboard', tipe: 'ikon', def: '#059669' },
      { id: 'kartu', label: 'Kartu pengawasan', tip: 'Kartu biru di halaman Pengawasan. Warna = latar kartu.', tipe: 'latar', def: '#3730a3' }
    ]
  };
  TKA.dgJudul = id => { const it = TKA.TEMA.dg.filter(x => x.id === id)[0]; return String(S.setting['dgj_' + id] || '').trim() || (it ? it.label : id); };
  TKA.dgIkon = id => { const it = TKA.TEMA.dg.filter(x => x.id === id)[0]; return String(S.setting['dgi_' + id] || '').trim() || (it && it.ikon) || 'help'; };
  // Versi aplikasi untuk manifest (ditampilkan Windows/Chrome pada aplikasi terpasang). Samakan dengan APP_VERSION di backend/Core.gs
  TKA.APP_VER = '5.0.0';
  const HEX = /^#[0-9a-f]{6}$/i;
  TKA.warnaValid = v => (HEX.test(v || '') ? v : '');
  TKA.warnaDg = id => { const it = TKA.TEMA.dg.filter(x => x.id === id)[0]; return TKA.warnaValid(S.setting['dgw_' + id]) || (it ? it.def : '#1e3a5f'); };
  TKA.dgTampil = id => String(S.setting['dgv_' + id]) !== '0';
  TKA.judulApp = () => S.setting.judul_aplikasi || 'CBT Simulasi TKA Sekolah';
  TKA.wh = (k, def) => TKA.warnaValid(S.setting['wh_' + k]) || def;
  // Warna login dan menu samping lewat variabel CSS agar langsung berlaku di semua halaman.
  TKA.applyTheme = function () {
    const r = document.documentElement.style;
    r.setProperty('--brand-login', TKA.warnaValid(S.setting.warna_login) || TKA.TEMA.bawaan);
    r.setProperty('--brand-side', TKA.warnaValid(S.setting.warna_sidebar) || TKA.TEMA.bawaan);
    TKA.setThemeMeta();
    if (TKA.applyManifest) TKA.applyManifest();
    if (TKA.updRefresh) TKA.updRefresh();
  };
  // Warna bilah status & navigasi (theme-color): warna halaman login saat belum masuk, warna sidebar setelah masuk
  TKA.setThemeMeta = function () {
    const tc = document.querySelector('meta[name="theme-color"]'); if (!tc) return;
    const warna = S.user ? (TKA.warnaValid(S.setting.warna_sidebar) || TKA.TEMA.bawaan) : (TKA.warnaValid(S.setting.warna_login) || TKA.TEMA.bawaan);
    tc.setAttribute('content', warna);
  };
  // Nama aplikasi saat dipasang mengikuti Judul aplikasi dari admin (manifest dibuat ulang saat judul berubah)
  TKA.applyManifest = function () {
    const judul = TKA.judulApp();
    const warnaLogin = TKA.warnaValid(S.setting.warna_login) || TKA.TEMA.bawaan;
    if (TKA._mfJudul === judul + '|' + warnaLogin) return;
    TKA._mfJudul = judul + '|' + warnaLogin;
    const base = new URL('./', location.href).href;
    const m = {
      name: judul, short_name: judul, version: TKA.APP_VER, id: base, start_url: base + 'index.html', scope: base,
      display: 'standalone', orientation: 'any', background_color: warnaLogin, theme_color: warnaLogin, lang: 'id',
      icons: [
        { src: base + 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: base + 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: base + 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
      ]
    };
    try {
      const url = URL.createObjectURL(new Blob([JSON.stringify(m)], { type: 'application/manifest+json' }));
      const link = document.querySelector('link[rel="manifest"]'); if (link) link.href = url;
    } catch (e) {}
    let ap = document.querySelector('meta[name="apple-mobile-web-app-title"]');
    if (ap) ap.setAttribute('content', judul);
  };
  // Bilah "Versi baru tersedia" di bawah halaman login (hanya saat belum masuk)
  // Bilah di bawah halaman login: notifikasi update, tombol Pasang, atau petunjuk iPhone
  TKA.updRefresh = function () {
    const b = document.getElementById('updBar'); if (!b) return;
    const bisaTampil = !S.user && !pwaStandalone() && !TKA.installed;
    const adaUpdate = !!TKA._updatePending;
    const bisaPasang = !!TKA.installEvt;
    const iosHint = !bisaPasang && pwaIos();
    const tampil = bisaTampil && adaUpdate;
    b.classList.toggle('hide', !tampil);
    if (!tampil) return;
    const teks = document.getElementById('updTeks');
    if (teks) teks.textContent = adaUpdate ? 'Versi baru tersedia. Muat ulang untuk memakai pembaruan.'
      : (bisaPasang ? 'Pasang aplikasi ini di perangkat Anda.' : 'Di iPhone: ketuk Bagikan lalu Tambah ke Layar Utama.');
    const bt = document.getElementById('updBtn'); if (bt) bt.classList.toggle('hide', !adaUpdate);
    const bp = document.getElementById('updPasang'); if (bp) bp.classList.toggle('hide', !bisaPasang);
  };
  TKA.pasang = async function () {
    const ev = TKA.installEvt; if (!ev) return;
    ev.prompt();
    try { const r = await ev.userChoice; if (r && r.outcome === 'accepted') TKA.installed = true; } catch (e) {}
    TKA.installEvt = null; TKA.updRefresh(); pwaRefresh();
  };
  TKA.showUpdate = function (reg) { TKA._updReg = reg; TKA._updatePending = true; TKA.updRefresh(); };
  TKA.updMuat = function () {
    TKA._reloadOnUpdate = true;
    const w = TKA._updReg && TKA._updReg.waiting;
    if (w) w.postMessage('skip'); else location.reload();
  };
  // Halaman login tidak bisa diperbesar (cubit/pinch) dan ketuk dua kali juga tidak memperbesar
  ['gesturestart','gesturechange','gestureend'].forEach(ev => document.addEventListener(ev, e => { if (document.querySelector('.and')) e.preventDefault(); }, { passive: false }));
  // Desktop (mouse & keyboard): zoom dengan Ctrl + scroll atau Ctrl + (+ / - / 0) dicegah di seluruh aplikasi
  const desktopMouse = () => !window.matchMedia('(pointer: coarse)').matches;
  document.addEventListener('wheel', e => { if ((e.ctrlKey || e.metaKey) && desktopMouse()) e.preventDefault(); }, { passive: false });
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && desktopMouse() && ['+', '-', '=', '0', 'Add', 'Subtract'].indexOf(e.key) > -1) e.preventDefault();
  });
  let ketukTerakhir = 0;
  document.addEventListener('touchend', e => {
    if (!document.querySelector('.and')) return;
    const now = Date.now(); if (now - ketukTerakhir < 350) e.preventDefault(); ketukTerakhir = now;
  }, { passive: false });
  document.addEventListener('click', e => {
    if (e.target.closest && e.target.closest('#pwCardBtn')) TKA.pasang();
    if (e.target.closest && e.target.closest('#updBtn')) TKA.updMuat();
    if (e.target.closest && e.target.closest('#updPasang')) TKA.pasang();
  });

  // ------------------------------------------------------------ splash
  const splashT0 = Date.now();
  // minMs: lama splash ditampilkan sejak aplikasi dibuka (halaman masuk = 5 detik; sudah masuk = langsung hilang).
  TKA.hideSplash = function (minMs) {
    const s = document.getElementById('splash');
    if (!s || s.classList.contains('out')) return;
    const min = minMs === undefined ? 5000 : minMs;
    const tunggu = Math.max(0, min - (Date.now() - splashT0));
    setTimeout(() => { s.classList.add('out'); setTimeout(() => s.remove(), 550); }, tunggu);
  };

  // ------------------------------------------------------------ sesi
  const tokExp = t => { try { return JSON.parse(atob(String(t).split('.')[0].replace(/-/g, '+').replace(/_/g, '/'))).x || 0; } catch (e) { return 0; } };
  // Sesi selalu disimpan di penyimpanan lokal perangkat, sehingga aplikasi tetap masuk setelah ditutup.
  // Keluar hanya dilakukan lewat tombol Keluar (atau bila sesi kedaluwarsa / dicabut admin).
  function saveAuth() {
    try { localStorage.setItem(AUTH, JSON.stringify({ token: A.token, user: S.user })); } catch (e) {}
    try { sessionStorage.removeItem(AUTH); } catch (e) {}
  }
  function loadAuth() {
    try { return JSON.parse(localStorage.getItem(AUTH) || sessionStorage.getItem(AUTH)); } catch (e) { return null; }
  }
  function pubSetting(s) { if (s) { S.setting = Object.assign(S.setting, s); try { localStorage.setItem(PUB, JSON.stringify(S.setting)); } catch (e) {} TKA.applyTheme(); } }
  TKA.logout = function (silent) {
    if (A.token && !silent) A.call('auth.logout').catch(() => {});
    C.clearUser();
    localStorage.removeItem(AUTH); sessionStorage.removeItem(AUTH);
    A.token = ''; S.user = null; S.boot = null; TKA.D.m = {};
    if (cleanup) { try { cleanup(); } catch (e) {} cleanup = null; }
    U.closeAll(); document.querySelectorAll('.exam,.lock,.warnov').forEach(n => n.remove());
    location.hash = ''; showLogin(silent ? 'Sesi Anda berakhir. Silakan masuk kembali.' : '');
  };
  A.onAuthFail = () => { if (S.user) TKA.logout(true); };

  // ------------------------------------------------------------ boot
  // Data boot tidak memuat pengaturan; pengaturan diambil dari ping (dikirim bersamaan agar selalu terbaru)
  TKA.refreshBoot = async function () {
    const [j, p] = await Promise.all([A.call('boot', {}, { read: true }), A.call('ping', {}, { read: true, retry: 1 }).catch(() => null)]);
    S.boot = j; C.set('boot', j); pubSetting(j.setting);
    if (p && p.setting) pubSetting(p.setting);
    return j;
  };

  // ------------------------------------------------------------ login
  function showLogin(msg) {
    started = false; TKA.hideSplash(5000);
    try { Object.assign(S.setting, JSON.parse(localStorage.getItem(PUB) || '{}')); } catch (e) {}
    TKA.applyTheme();
    const st = S.setting, nm = st.nama_sekolah || 'Simulasi TKA';
    document.getElementById('app').innerHTML =
      '<div class="and"><header class="and-top">' + U.logoEl(S.setting.logo_url, '68px') + '' +
      '<h1>' + esc(TKA.judulApp()) + '</h1><p id="lsub">' + esc(nm) + (st.tahun_ajaran ? ' · ' + esc(st.tahun_ajaran) : '') + '</p></header>' +
      '<main class="and-sheet"><div class="seg" id="lseg"><button data-a="l_role" data-r="siswa" class="on">Siswa</button><button data-a="l_role" data-r="guru">Pengawas</button><button data-a="l_role" data-r="admin">Admin</button></div>' +
      '<div id="lerr" class="alert err hide"></div><div class="col g16" id="lform"></div>' +
      '<div class="pw-card hide" id="pwCard"><span class="pw-ic">' + I('install_mobile') + '</span><div class="pw-tx"><b>Pasang aplikasi</b><span class="xs muted" id="pwCardTeks"></span></div><button type="button" class="btn brand sm" id="pwCardBtn">Pasang</button></div>' + '<div class="links"><button data-a="h_tertib">' + I('gavel', 'sm') + 'Tata tertib</button><button data-a="h_bantuan">' + I('help', 'sm') + 'Bantuan</button><button data-a="h_uji">' + I('devices', 'sm') + 'Uji perangkat</button></div></main></div>';
    if (msg) lerr(msg);
    loginForm('siswa');
    pwaRefresh();
    // "bangunkan" server Apps Script sejak halaman login terbuka (mengurangi cold start saat menekan Masuk)
    A.call('ping', {}, { read: true, retry: 1 }).then(j => { pubSetting(j.setting); const e = $('#lsub'); if (e) e.textContent = (j.setting.nama_sekolah || '') + (j.setting.tahun_ajaran ? ' · ' + j.setting.tahun_ajaran : ''); }).catch(() => {});
  }
  // Kartu "Pasang aplikasi" untuk desktop dan HP. Tombol Pasang hanya tampil bila browser mengizinkan pemasangan langsung;
  // jika tidak (Safari, Firefox, iPhone), kartu memberi petunjuk sesuai perangkat.
  function pwaStandalone() { return matchMedia('(display-mode: standalone)').matches || !!navigator.standalone; }
  function pwaIos() { return /iphone|ipad|ipod/i.test(navigator.userAgent) && !pwaStandalone(); }
  function pwaPerangkat() {
    const ua = navigator.userAgent;
    return (/iphone|ipad|ipod|android|mobile/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) ? 'hp' : 'desktop';
  }
  function pwaPetunjuk() {
    const ua = navigator.userAgent;
    if (/iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'Di iPhone atau iPad: ketuk ikon Bagikan di Safari, lalu pilih Tambah ke Layar Utama.';
    if (/android/i.test(ua)) return 'Di Android: buka menu browser (titik tiga), lalu pilih Tambahkan ke layar utama atau Instal aplikasi.';
    if (/edg|chrome|chromium/i.test(ua)) return 'Di komputer: klik ikon pasang di bilah alamat, atau menu titik tiga lalu pilih Instal Simulasi TKA.';
    if (/safari/i.test(ua)) return 'Di Mac: pilih menu File lalu Tambahkan ke Dock.';
    return 'Untuk memasang di komputer, gunakan Chrome atau Edge.';
  }
  // Kartu "Pasang aplikasi" untuk desktop dan HP; teks dan ikon mengikuti perangkat
  function pwaRefresh() {
    const card = document.getElementById('pwCard'); if (!card) return;
    const tampil = !pwaStandalone() && !TKA.installed;
    card.classList.toggle('hide', !tampil);
    if (!tampil) return;
    const perangkat = pwaPerangkat();
    const ic = card.querySelector('.pw-ic'); if (ic) ic.innerHTML = I(perangkat === 'desktop' ? 'install_desktop' : 'install_mobile');
    const teks = document.getElementById('pwCardTeks');
    const btn = document.getElementById('pwCardBtn');
    if (TKA.installEvt) {
      if (teks) teks.textContent = perangkat === 'desktop'
        ? 'Buka cepat dari desktop dan tetap bisa dipakai saat offline.'
        : 'Buka cepat dari layar utama dan tetap bisa dipakai saat offline.';
      if (btn) btn.classList.remove('hide');
    } else {
      if (teks) teks.textContent = pwaIos() ? 'Di iPhone: ketuk Bagikan lalu Tambah ke Layar Utama.' : pwaPetunjuk();
      if (btn) btn.classList.add('hide');
    }
  }
  function showPwa(on) { if (on) pwaRefresh(); else { const b = document.getElementById('pwa'); if (b) b.classList.add('hide'); } }
  TKA.actions.l_install = async () => {
    const e = TKA.installEvt; if (!e) return;
    e.prompt();
    const r = await e.userChoice.catch(() => null);
    TKA.installEvt = null;
    if (r && r.outcome === 'accepted') { TKA.installed = true; U.toast('Aplikasi sedang dipasang.', 'ok'); }
    pwaRefresh();
  };
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); TKA.installEvt = e; if (!started) pwaRefresh(); TKA.updRefresh(); });
  window.addEventListener('appinstalled', () => { TKA.installEvt = null; TKA.installed = true; pwaRefresh(); TKA.updRefresh(); U.toast('Aplikasi sudah terpasang di perangkat Anda.', 'ok', 4000); });
  function lerr(m) { const e = $('#lerr'); if (!e) return; e.innerHTML = I('error', 'sm') + '<span>' + esc(m) + '</span>'; e.classList.toggle('hide', !m); }
  function loginForm(role) {
    S.role = role;
    U.$$('#lseg button').forEach(b => b.classList.toggle('on', b.dataset.r === role));
    const sw = role === 'siswa';
    $('#lform').innerHTML =
      '<div class="field"><label for="lu">' + (sw ? 'NISN' : (S.role === 'guru' ? 'NIP' : 'Username')) + '</label><div class="inpw">' + I(sw ? 'badge' : 'person') +
      '<input id="lu" class="input" ' + (sw ? 'inputmode="numeric" maxlength="10" placeholder="10 digit NISN"' : S.role === 'guru' ? 'inputmode="numeric" maxlength="18" placeholder="8–18 digit NIP"' : 'placeholder="Username"') + ' autocomplete="username" autocapitalize="none" spellcheck="false"></div></div>' +
      '<div class="field"><label for="lp">Kata sandi</label><div class="inpw">' + I('lock') + '<input id="lp" class="input" type="password" placeholder="Kata sandi" autocomplete="current-password"><button class="ibtn" type="button" data-a="l_eye" aria-label="Tampilkan sandi">' + I('visibility') + '</button></div></div>' +
      '<button class="btn lg block" id="lgo" data-a="l_go">Masuk ' + I('arrow_forward') + '</button>';
    lerr('');
    ['lu', 'lp'].forEach(id => { const e = $('#' + id); if (e) e.addEventListener('keydown', ev => { if (ev.key === 'Enter') doLogin(); }); });
    setTimeout(() => { const u = $('#lu'); if (u) u.focus(); }, 30);
  }
  async function doLogin() {
    const u = $('#lu').value.trim(), p = $('#lp').value, btn = $('#lgo');
    if (!u || !p) return lerr('Isi ' + (S.role === 'siswa' ? 'NISN' : 'username') + ' dan kata sandi.');
    if (S.role === 'siswa' && !/^\d{10}$/.test(u)) return lerr('NISN terdiri dari 10 digit angka.');
    if (S.role === 'guru' && !/^\d{8,18}$/.test(u)) return lerr('NIP terdiri dari 8–18 digit angka.');
    // Animasi loading saat Masuk (siswa, guru/pengawas, admin): tombol berkilau + spinner + titik berjalan
    btn.disabled = true; btn.classList.add('loading');
    btn.innerHTML = '<span class="lg-spin" aria-hidden="true"></span>Memeriksa<span class="lg-dots" aria-hidden="true"><i>.</i><i>.</i><i>.</i></span>';
    lerr('');
    try {
      const j = await A.call('auth.login', { peran: S.role, username: u, password: p });
      A.token = j.token; S.user = j.user; pubSetting(j.setting);
      S.boot = j.boot || null;
      saveAuth();
      if (S.boot) C.set('boot', S.boot);
      enterApp();
      if (!S.boot) TKA.refreshBoot().then(() => route()).catch(U.err);
    } catch (e) {
      btn.disabled = false; btn.classList.remove('loading'); btn.innerHTML = 'Masuk ' + I('arrow_forward');
      lerr(e.message); const pw = $('#lp'); if (pw) { pw.value = ''; pw.focus(); }
    }
  }

  // ------------------------------------------------------------ kerangka
  // Saklar menu guru (Pengaturan Sistem → Menu guru). Nilai '0' = nonaktif.
  const MENU_GURU = { 'paket-ujian': 'menu_paket_guru', 'jadwal': 'menu_jadwal_guru', 'pengawasan': 'menu_jadwal_guru', 'soal': 'menu_soal_guru' };
  TKA.menuGuruOff = function (key) { return !!(key && S.user && S.user.peran === 'guru' && S.setting && String(S.setting[key]) === '0'); };
  const NAV = {
    siswa: [['beranda', 'home', 'Beranda'], ['paket', 'assignment', 'Daftar Paket'], ['riwayat', 'history', 'Riwayat'], ['bantuan', 'help', 'Bantuan']],
    guru: [['dashboard', 'dashboard', 'Dashboard'], ['soal', 'quiz', 'Bank Soal'], ['paket-ujian', 'inventory_2', 'Paket Ujian'], ['jadwal', 'event', 'Jadwal Ujian'], ['monitoring', 'monitor_heart', 'Monitoring Live'], ['laporan', 'analytics', 'Laporan & Analisis']],
    admin: [['dashboard', 'dashboard', 'Dashboard'], ['pengguna', 'group', 'Manajemen Pengguna'], ['pengaturan-guru', 'manage_accounts', 'Pengaturan Guru & Pengawas'], ['cetak', 'id_card', 'Cetak Kartu & Data Pengguna'], ['kelas-mapel', 'school', 'Kelas Mapel & Ruang'], ['soal', 'quiz', 'Bank Soal'], ['paket-ujian', 'inventory_2', 'Paket Ujian'], ['jadwal', 'event', 'Jadwal Ujian'], ['monitoring', 'monitor_heart', 'Monitoring Live'], ['laporan', 'analytics', 'Laporan & Analisis'], ['pengaturan', 'settings', 'Pengaturan Sistem']]
  };
  function ensureShell() {
    const role = S.user.peran, app = document.getElementById('app');
    if (app.dataset.shell === role && $('#view')) return;
    app.dataset.shell = role;
    const nm = S.setting.nama_sekolah || 'Simulasi TKA', links = NAV[role];
    if (role === 'siswa') {
      app.innerHTML = '<header class="top"><div class="brand">' + U.logoEl(S.setting.logo_url, '36px') + '<span class="t">' + esc(nm) + '</span></div>' +
        '<nav>' + links.map(l => '<a href="#/' + l[0] + '" data-nav="' + l[0] + '">' + I(l[1], 'sm') + l[2] + '</a>').join('') + '</nav>' +
        '<div class="me"><span class="nm">' + esc(S.user.nama) + '</span><span class="avatar fotobtn" data-a="foto_me" role="button" aria-label="Foto profil" style="cursor:pointer">' + U.fotoEl(S.user, 36) + '</span><button class="ibtn" data-a="logout" aria-label="Keluar" title="Keluar">' + I('logout') + '</button></div></header>' +
        '<main id="view" class="page"></main>' +
        '<nav class="bnav">' + links.map(l => '<a href="#/' + l[0] + '" data-nav="' + l[0] + '">' + I(l[1]) + '<span>' + l[2].replace('Daftar ', '') + '</span></a>').join('') + '</nav>';
    } else {
      const sub = role === 'admin' ? 'Panel Administrator' : 'Portal Guru & Pengawas';
      app.innerHTML = '<aside class="side" id="side"><div class="brand">' + U.logoEl(S.setting.logo_url, '38px') + '<div>' + esc(TKA.judulApp()) + '<small>' + sub + '</small></div></div>' +
        '<nav>' + links.map(l => '<a href="#/' + l[0] + '" data-nav="' + l[0] + '">' + I(l[1]) + '<span>' + l[2] + '</span></a>').join('') + '</nav>' +
        '<div class="foot"><button data-a="logout">' + I('logout') + 'Keluar</button></div></aside><div class="scrim" id="scrim" data-a="menu"></div>' +
        '<div class="stf"><div class="sbar"><button class="ibtn menu" data-a="menu" aria-label="Menu">' + I('menu') + '</button><span class="sbar-logo">' + U.logoEl(S.setting.logo_url, '32px') + '</span><div class="grow"><b>' + esc(nm) + '</b><span class="sm muted hm2"> · ' + esc(S.setting.tahun_ajaran || '') + '</span></div>' +
        '<span class="sm muted nm" style="display:none"></span><div class="row g8"><div class="who" style="text-align:right;line-height:18px"><div class="sm b">' + esc(S.user.nama) + '</div><div class="xs muted">' + (role === 'admin' ? 'Administrator' : 'Guru / Pengawas') + '</div></div><span class="avatar fotobtn" data-a="foto_me" role="button" aria-label="Foto profil" style="cursor:pointer">' + U.fotoEl(S.user, 36) + '</span></div></div>' +
        '<main id="view" class="page"></main></div>';
    }
  }
  TKA.actions.menu = () => { const s = $('#side'), c = $('#scrim'); if (s) { s.classList.toggle('open'); c.classList.toggle('open'); } };
  TKA.actions.logout = async () => { if (await U.confirm('Keluar dari aplikasi?', { ok: 'Keluar', brand: true })) TKA.logout(); };

  function enterApp() {
    started = true;
    TKA.hideSplash(0);
    document.getElementById('app').dataset.shell = '';
    if (!location.hash || location.hash === '#') location.hash = '#/' + (S.user.peran === 'siswa' ? 'beranda' : 'dashboard');
    ensureShell();
    route();
    if (S.user.peran !== 'siswa') setTimeout(() => TKA.D.prefetch(S.user.peran === 'admin' ? ['soal', 'paket', 'jadwal', 'users'] : ['soal', 'paket', 'jadwal']), 400);
    if (S.boot && A.token) TKA.refreshBoot().then(() => { if (!document.querySelector('.exam')) { const v = $('#view'); if (v && v.dataset.live === '1') route(); } }).catch(() => {});
  }

  // ------------------------------------------------------------ router
  TKA.route = (roles, pat, fn, opt) => { [].concat(roles).forEach(r => { TKA.routes[r][pat] = Object.assign({ fn: fn }, opt || {}); }); };
  function match(role, path) {
    const segs = path.split('/').filter(Boolean), defs = TKA.routes[role];
    for (const pat in defs) {
      const ps = pat.split('/'); if (ps.length !== segs.length) continue;
      const params = {}; let ok = true;
      ps.forEach((p, k) => { if (p[0] === ':') params[p.slice(1)] = decodeURIComponent(segs[k]); else if (p !== segs[k]) ok = false; });
      if (ok) return { def: defs[pat], params: params };
    }
    return null;
  }
  TKA.go = p => { const h = '#/' + p; if (location.hash === h) route(); else location.hash = h; };
  async function route() {
    if (!S.user || !started) return;
    const my = ++rid;
    if (cleanup) { try { cleanup(); } catch (e) {} cleanup = null; }
    const raw = (location.hash || '').replace(/^#\/?/, ''), path = raw.split('?')[0], q = new URLSearchParams(raw.split('?')[1] || '');
    if (TKA.examActive && path.indexOf('ujian/') !== 0) { location.replace('#/ujian/' + TKA.examActive); return; }
    const m = match(S.user.peran, path) || match(S.user.peran, S.user.peran === 'siswa' ? 'beranda' : 'dashboard');
    ensureShell();
    const sec = (path.split('/')[0]) || (S.user.peran === 'siswa' ? 'beranda' : 'dashboard');
    if (S.user.peran === 'guru' && TKA.menuGuruOff(MENU_GURU[sec])) { location.replace('#/dashboard'); return; }
    U.$$('[data-nav]').forEach(a => a.classList.toggle('on', a.dataset.nav === sec || (sec === 'hasil' && a.dataset.nav === 'riwayat')));
    if (S.user.peran === 'guru') U.$$('[data-nav]').forEach(a => { a.style.display = TKA.menuGuruOff(MENU_GURU[a.dataset.nav]) ? 'none' : ''; });
    const side = $('#side'); if (side) { side.classList.remove('open'); $('#scrim').classList.remove('open'); }
    const root = $('#view'); root.dataset.live = '';
    if (!m.def.full) window.scrollTo(0, 0);
    try {
      const c = await m.def.fn({ root: root, params: m.params, path: path, q: q, go: TKA.go, live: () => { root.dataset.live = '1'; } });
      if (my !== rid) { if (typeof c === 'function') c(); return; }
      cleanup = typeof c === 'function' ? c : null;
    } catch (e) { if (my === rid) { root.innerHTML = '<div class="card">' + U.empty('error', 'Gagal memuat halaman', e.message, '<button class="btn mt16" data-a="reload">Coba lagi</button>') + '</div>'; } }
  }
  TKA.actions.reload = () => route();
  window.addEventListener('hashchange', route);

  // ------------------------------------------------------------ bantuan & uji perangkat
  TKA.actions.h_tertib = () => U.modal({ title: 'Tata tertib ujian', body:
    '<ol class="col g8" style="padding-left:18px;margin:0"><li>Gunakan akun sendiri. Jangan membagikan NISN, kata sandi, atau token sesi.</li><li>Kerjakan secara mandiri; dilarang bekerja sama atau membuka sumber lain.</li><li>Selama ujian, jangan berpindah tab/aplikasi atau keluar dari layar penuh. Pelanggaran dicatat, dan setelah batas tertentu sesi <b>dikunci</b> sampai pengawas membukanya.</li><li>Jawaban tersimpan otomatis. Bila koneksi terputus, tetap kerjakan; jawaban dikirim ulang saat tersambung.</li><li>Ujian berakhir otomatis saat waktu habis. Tekan <b>Selesai & Kumpulkan</b> bila sudah yakin.</li></ol>', footer: '<button class="btn" data-a="m_close">Mengerti</button>' });
  TKA.actions.h_bantuan = () => {
    const wa = String(S.setting.wa_proktor || '').replace(/\D/g, '');
    U.modal({ title: 'Bantuan', body: '<div class="col g16"><div><h4>Tidak bisa masuk?</h4><p class="sm muted">Pastikan NISN 10 digit dan kata sandi sesuai kartu peserta. Setelah 5 kali salah, akun terkunci sementara; minta pengawas/admin mereset.</p></div>' +
      '<div><h4>Token sesi ujian</h4><p class="sm muted">Token diberikan pengawas di ruang ujian. Isi token saat Anda menekan Mulai pada ujian terjadwal.</p></div>' +
      '<div><h4>Layar terkunci saat ujian?</h4><p class="sm muted">Panggil pengawas. Pengawas akan memberi kode 6 karakter atau membuka kunci langsung. Waktu selama terkunci tidak mengurangi jatah Anda.</p></div>' +
      (wa ? '<a class="btn ok" target="_blank" rel="noopener" href="https://wa.me/' + wa + '">' + I('chat') + 'Hubungi pengawas via WhatsApp</a>' : '') + '</div>', footer: '<button class="btn" data-a="m_close">Tutup</button>' });
  };
  TKA.actions.h_uji = async () => {
    const h = U.modal({ title: 'Uji perangkat', sub: 'Pastikan perangkat siap sebelum ujian.', body: '<div id="ujb" class="col g8">' + U.skel(3, 36) + '</div>', footer: '<button class="btn" data-a="m_close">Tutup</button>' });
    const rows = []; const add = (ok, t, d) => rows.push('<div class="row g8">' + I(ok === null ? 'info' : ok ? 'check_circle' : 'cancel', 'f') + '<div class="grow"><div class="b sm">' + t + '</div><div class="xs muted">' + d + '</div></div></div>');
    let ms = 0, serverOk = false;
    try { const t0 = Date.now(); await A.call('ping', {}, { retry: 0, timeout: 15000 }); ms = Date.now() - t0; serverOk = true; } catch (e) {}
    add(navigator.onLine, 'Koneksi internet', navigator.onLine ? 'Terhubung.' : 'Tidak terhubung.');
    add(serverOk && ms < 4000, 'Server ujian', serverOk ? 'Respons ' + ms + ' ms' + (ms > 2500 ? ' (lambat)' : '') : 'Tidak dapat dijangkau.');
    let ls = false; try { localStorage.setItem('tka:t', '1'); localStorage.removeItem('tka:t'); ls = true; } catch (e) {}
    add(ls, 'Penyimpanan lokal', ls ? 'Aktif (cadangan jawaban saat offline).' : 'Dinonaktifkan. Jangan gunakan mode privat.');
    add(!!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen), 'Layar penuh', (document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen) ? 'Didukung.' : 'Tidak didukung peramban ini; deteksi pindah tab tetap aktif.');
    add(Math.abs(A.offset) < 60000, 'Jam perangkat', Math.abs(A.offset) < 60000 ? 'Sinkron dengan server (selisih ' + Math.round(A.offset / 1000) + ' dtk).' : 'Selisih ' + Math.round(A.offset / 60000) + ' menit dengan server. Timer tetap memakai jam server.');
    add(null, 'Layar', window.innerWidth + '×' + window.innerHeight + ' px');
    const b = h.$('#ujb'); if (b) b.innerHTML = rows.join('');
  };
  TKA.refreshShell = () => { const app = document.getElementById('app'); app.dataset.shell = ''; ensureShell(); route(); };
  // Dialog foto profil: pengguna mengubah fotonya sendiri; admin juga dapat mengubah foto siapa pun.
  TKA.fotoModal = function (u, self, onDone) {
    const h = U.modal({ title: 'Foto profil', sub: esc(u.nama), body:
      '<div class="col g16" style="align-items:center"><div id="fpv">' + U.fotoEl(u, 120) + '</div>' +
      '<div class="row g8 wrap" style="justify-content:center"><label class="btn sec" style="cursor:pointer">' + I('upload') + 'Unggah foto<input type="file" id="ffile" accept="image/*" hidden></label>' + (u.foto ? '<button class="btn dsec" id="fdel">' + I('delete') + 'Hapus foto</button>' : '') + '</div>' +
      '<p class="xs muted tc">Tanpa foto, aplikasi menampilkan avatar default. Foto dikecilkan dan dipotong persegi secara otomatis.</p></div>',
      footer: '<button class="btn" data-a="m_close">Selesai</button>' });
    const done = foto => {
      u.foto = foto;
      if (self) { S.user.foto = foto; if (S.boot && S.boot.profil) S.boot.profil.foto = foto; saveAuth(); }
      U.toast(foto ? 'Foto profil diperbarui.' : 'Foto dihapus. Avatar default digunakan.', 'ok');
      h.close(); if (onDone) onDone(); if (self) TKA.refreshShell();
    };
    h.$('#ffile').onchange = async ev => {
      const f = ev.target.files[0]; if (!f) return;
      try {
        const data = (await U.kecilkanGambar(f, 320, true)).split(',')[1];
        const body = { mime: 'image/jpeg', nama: 'foto', data: data }; if (!self) body.id = u.id;
        const j = await A.call('pengguna.foto', body, { timeout: 60000, retry: 0 });
        done(j.foto);
      } catch (e) { U.err(e); }
    };
    const del = h.$('#fdel');
    if (del) del.onclick = async () => { try { const body = { hapus: true }; if (!self) body.id = u.id; await A.call('pengguna.foto', body); done(''); } catch (e) { U.err(e); } };
    // Guru mengatur sendiri kelas yang diajarnya (dipakai untuk membatasi jadwal ujian). Pilihan berupa chip.
    if (self && S.user.peran === 'guru') {
      const kelasAll = (S.boot && S.boot.kelas) || [];
      const sel = new Set(String((S.boot && S.boot.profil && S.boot.profil.kelas_ajar) || '').split(',').filter(Boolean));
      let awal = Array.from(sel).sort().join(',');
      const blok = document.createElement('div'); blok.className = 'card flat soft col g12 mt16 kajar';
      const ringkas = () => { const n = sel.size; return n ? n + ' kelas dipilih' : 'Belum ada kelas dipilih'; };
      const gambar = () => {
        const box = blok.querySelector('#kchips');
        box.innerHTML = kelasAll.length ? kelasAll.map(k => { const on = sel.has(k.id_kelas); return '<button type="button" class="kchip' + (on ? ' on' : '') + '" data-kid="' + esc(k.id_kelas) + '" aria-pressed="' + on + '">' + (on ? I('check', 'sm') : '') + esc(k.nama_kelas) + '</button>'; }).join('') : '<p class="sm muted">Belum ada kelas di data master.</p>';
        blok.querySelector('#kringkas').textContent = ringkas();
        const sudahBeda = Array.from(sel).sort().join(',') !== awal;
        const tb = blok.querySelector('#kajarsv'); tb.classList.toggle('off', !sudahBeda);
      };
      blok.innerHTML = '<div class="row sp"><h4>Kelas yang saya ajar</h4><span class="sm muted" id="kringkas"></span></div>' +
        '<p class="xs muted" style="margin-top:-6px">Ketuk kelas untuk memilih atau membatalkan. Jadwal ujian hanya dapat dibuat untuk kelas yang dipilih.</p>' +
        '<div class="kchips" id="kchips"></div>' +
        '<div class="row sp wrap"><button class="btn ghost sm" type="button" id="kclr">Kosongkan</button><button class="btn sm" type="button" id="kajarsv">' + I('save', 'sm') + 'Simpan kelas</button></div>';
      h.el.querySelector('.mdl-b').appendChild(blok);
      blok.querySelector('#kchips').addEventListener('click', e => {
        const b = e.target.closest('[data-kid]'); if (!b) return;
        const id = b.dataset.kid; sel.has(id) ? sel.delete(id) : sel.add(id); gambar();
      });
      blok.querySelector('#kclr').onclick = () => { sel.clear(); gambar(); };
      blok.querySelector('#kajarsv').onclick = async () => {
        const ids = Array.from(sel);
        const btn = blok.querySelector('#kajarsv'); btn.disabled = true;
        try {
          await A.call('guru.kelas', { kelas_ajar: ids });
          S.boot.profil.kelas_ajar = ids.join(','); awal = ids.slice().sort().join(',');
          U.toast('Kelas yang diajar disimpan.', 'ok'); gambar();
        } catch (e) { U.err(e); }
        finally { btn.disabled = false; }
      };
      gambar();
    }
  };
  TKA.actions.foto_me = () => TKA.fotoModal(S.user, true);
  TKA.actions.l_role = el => loginForm(el.dataset.r);
  TKA.actions.l_eye = el => { const p = $('#lp'); p.type = p.type === 'password' ? 'text' : 'password'; el.querySelector('.i').textContent = p.type === 'password' ? 'visibility' : 'visibility_off'; };
  TKA.actions.l_go = doLogin;

  // ------------------------------------------------------------ delegasi event global
  document.addEventListener('click', e => {
    const g = e.target.closest('[data-go]'); if (g) { TKA.go(g.dataset.go); return; }
    const el = e.target.closest('[data-a]'); if (!el) return;
    const f = TKA.actions[el.dataset.a]; if (f) { e.preventDefault && el.tagName === 'A' && e.preventDefault(); const r = f(el, e); if (r && r.catch) r.catch(U.err); }
  });
  ['input', 'change'].forEach(ev => document.addEventListener(ev, e => {
    const el = e.target.closest('[data-i]'); if (!el) return;
    if (ev === 'input' && el.tagName === 'SELECT') return;
    if (ev === 'change' && el.dataset.ev === 'input') return;
    const f = TKA.inputs[el.dataset.i]; if (f) f(el, e);
  }));
  window.addEventListener('unhandledrejection', e => { if (e.reason && e.reason.message && !e.reason.offline) console.warn(e.reason); });
  window.addEventListener('offline', () => U.toast('Anda sedang offline.', 'warn'));
  window.addEventListener('online', () => U.toast('Kembali online.', 'ok', 2000));

  // ------------------------------------------------------------ mulai
  TKA.start = function () {
    try { Object.assign(S.setting, JSON.parse(localStorage.getItem(PUB) || '{}')); } catch (e) {}
    const au = loadAuth();
    if (au && au.token && tokExp(au.token) > Date.now() + 60000) {
      A.token = au.token; S.user = au.user;
      const cb = C.get('boot'); if (cb) S.boot = cb.v;
      enterApp();
      if (!S.boot) TKA.refreshBoot().then(() => route()).catch(e => { if (!e.code) U.err(e); });
      else TKA.refreshBoot().then(() => { if (!document.querySelector('.exam')) route(); }).catch(() => {});
    } else { localStorage.removeItem(AUTH); sessionStorage.removeItem(AUTH); showLogin(); }
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (TKA._reloadOnUpdate) location.reload(); });
      navigator.serviceWorker.register('./sw.js').then(reg => {
        if (reg.waiting && navigator.serviceWorker.controller) TKA.showUpdate(reg);
        reg.addEventListener('updatefound', () => {
          const nw = reg.installing; if (!nw) return;
          nw.addEventListener('statechange', () => { if (nw.state === 'installed' && navigator.serviceWorker.controller) TKA.showUpdate(reg); });
        });
      }).catch(() => {});
    }
  };
  document.addEventListener('DOMContentLoaded', TKA.start);
})();
