/* ==========================================================
   Media pembelajaran Round Robin: Materi, Latihan Soal, Kuis
   Memakai fungsi dari script.js (hitungRoundRobin, esc, bulat, PALET, pergi)
   ========================================================== */

var contohTertunda = null;

function footerHtml() {
  return '<footer>Media pembelajaran Round Robin · dibuat dengan HTML, CSS &amp; JavaScript</footer>';
}

function setNav(h) {
  var aktif = (h === 'materi' || h === 'latihan' || h === 'kuis') ? h : 'simulator';
  Array.prototype.forEach.call(document.querySelectorAll('.nav a'), function (a) {
    a.classList.toggle('on', a.getAttribute('data-n') === aktif);
  });
}

function cobaSimulator(key) {
  contohTertunda = key;
  pergi('#/');
}

function tampilBelajar(h) {
  var isi = h === 'materi' ? materiHtml() : (h === 'latihan' ? latihanHtml() : kuisHtml());
  document.getElementById('app').innerHTML = isi + footerHtml();
  window.scrollTo(0, 0);
  if (h === 'latihan') soalBaru();
  if (h === 'kuis') mulaiKuis();
}

/* ---------- Potongan yang dipakai bersama ---------- */
function ganttStatis(hasil) {
  var h = '<div class="gantt-track"><div class="gantt">';
  hasil.gantt.forEach(function (g) {
    var lebar = bulat((g.selesai - g.mulai) / hasil.total * 100, 4);
    var warna = g.idx === null ? '#475569' : PALET[g.idx % PALET.length];
    h += '<div class="blok show instant' + (g.idx === null ? ' idle' : '') + '" style="width: ' + lebar + '%; --c: ' + warna + '">' +
      '<div class="fill"></div><span class="label mono">' + esc(g.nama) + '</span></div>';
  });
  h += '</div></div><div class="ticks mono">';
  hasil.gantt.forEach(function (g, k) {
    h += '<span class="tick' + (k === 0 ? ' first' : '') + '" style="left: ' + bulat(g.mulai / hasil.total * 100, 4) + '%">' + g.mulai + '</span>';
  });
  return h + '<span class="tick last" style="left: 100%">' + hasil.total + '</span></div>';
}

function pembahasanHtml(hasil, q) {
  var sisa = hasil.baris.map(function (b) { return b.bt; });
  var h = '<ul class="log" style="max-height:none">';
  hasil.gantt.forEach(function (g) {
    var dur = g.selesai - g.mulai;
    var antre = g.queue.length
      ? g.queue.map(function (x) { return esc(hasil.baris[x].nama); }).join(' → ')
      : 'kosong';
    var warna = g.idx === null ? '#64748b' : PALET[g.idx % PALET.length];
    var isi;
    if (g.idx === null) {
      isi = '<div class="lh">CPU idle, menunggu proses berikutnya datang</div>' +
        '<span class="lf">Durasi idle = ' + g.selesai + ' − ' + g.mulai + ' = <b>' + dur + '</b></span>' +
        '<span class="lf">Antrean: ' + antre + '</span>';
    } else {
      var b = hasil.baris[g.idx];
      var sebelum = sisa[g.idx];
      var sesudah = sebelum - dur;
      sisa[g.idx] = sesudah;
      isi = '<div class="lh">' + esc(g.nama) + ' dijalankan</div>' +
        '<span class="lf">Durasi = min(Q, sisa) = min(' + q + ', ' + sebelum + ') = <b>' + dur + '</b></span>' +
        '<span class="lf">Waktu selesai = ' + g.mulai + ' + ' + dur + ' = <b>' + g.selesai + '</b></span>' +
        '<span class="lf">Sisa burst = ' + sebelum + ' − ' + dur + ' = <b>' + sesudah + '</b>' +
        (sesudah > 0 ? ' → kembali ke antrean' : ' → selesai') + '</span>';
      if (sesudah <= 0) {
        isi += '<span class="lf ok">CT = ' + g.selesai + '</span>' +
          '<span class="lf ok">TAT = CT − AT = ' + g.selesai + ' − ' + b.at + ' = <b>' + b.tat + '</b></span>' +
          '<span class="lf ok">WT = TAT − BT = ' + b.tat + ' − ' + b.bt + ' = <b>' + b.wt + '</b></span>';
      }
      isi += '<span class="lf">Antrean: ' + antre + '</span>';
    }
    h += '<li><span class="dot" style="--c:' + warna + '"></span>' +
      '<span class="lt mono">t=' + g.mulai + '→' + g.selesai + '</span><div class="lb">' + isi + '</div></li>';
  });
  var tat = hasil.baris.map(function (b) { return b.tat; });
  var wt = hasil.baris.map(function (b) { return b.wt; });
  h += '<li class="sum"><span class="dot" style="--c:#10b981"></span><span class="lt mono">selesai</span><div class="lb">' +
    '<div class="lh">Ringkasan hasil</div>' +
    '<span class="lf">Rata-rata TAT = (' + tat.join(' + ') + ') / ' + tat.length + ' = <b>' + hasil.rata_tat + '</b></span>' +
    '<span class="lf">Rata-rata WT = (' + wt.join(' + ') + ') / ' + wt.length + ' = <b>' + hasil.rata_wt + '</b></span>' +
    '</div></li></ul>';
  return h;
}

function tabelHasil(hasil) {
  var h = '<div class="table-wrap"><table><thead><tr><th>Proses</th><th class="n">AT</th><th class="n">BT</th><th class="n">CT</th><th class="n">TAT</th><th class="n">WT</th></tr></thead><tbody>';
  hasil.baris.forEach(function (b, i) {
    h += '<tr><td><span class="proc" style="--c: ' + PALET[i % PALET.length] + '"><span class="dot"></span>' + esc(b.nama) + '</span></td>' +
      '<td class="n">' + b.at + '</td><td class="n">' + b.bt + '</td><td class="n">' + b.ct + '</td><td class="n">' + b.tat + '</td><td class="n">' + b.wt + '</td></tr>';
  });
  return h + '</tbody><tfoot><tr><td colspan="4">Rata-rata</td><td class="n">' + hasil.rata_tat + '</td><td class="n">' + hasil.rata_wt + '</td></tr></tfoot></table></div>';
}

function tabelQuantum(proses) {
  var h = '<div class="table-wrap"><table><thead><tr><th class="n">Quantum</th><th class="n">Jumlah langkah</th><th class="n">Perpindahan proses</th><th class="n">Rata-rata TAT</th><th class="n">Rata-rata WT</th></tr></thead><tbody>';
  for (var q = 1; q <= 8; q++) {
    var r = hitungRoundRobin(proses, q);
    h += '<tr><td class="n"><span class="qbadge">Q=' + q + '</span></td><td class="n">' + r.gantt.length + '</td><td class="n">' + (r.gantt.length - 1) + '</td>' +
      '<td class="n">' + r.rata_tat + '</td><td class="n">' + r.rata_wt + '</td></tr>';
  }
  return h + '</tbody></table></div>';
}

/* ==========================================================
   MATERI
   ========================================================== */
function materiHtml() {
  var proses = [{ nama: 'P1', at: 0, bt: 5 }, { nama: 'P2', at: 1, bt: 3 }, { nama: 'P3', at: 2, bt: 8 }];
  var hasil = hitungRoundRobin(proses, 3);

  var h = '<section class="hero compact rise"><div>' +
    '<span class="eyebrow"><i></i>Materi</span>' +
    '<h2>Memahami penjadwalan CPU dengan <span class="grad">Round Robin</span>.</h2>' +
    '</div></section>';

  h += '<section class="card prose"><div class="card-h"><h2>Tujuan pembelajaran</h2><span class="sub">Setelah belajar, kamu mampu:</span></div>' +
    '<ul>' +
      '<li>Menjelaskan fungsi penjadwalan CPU dan cara kerja algoritma Round Robin.</li>' +
      '<li>Menyebutkan arti AT, BT, CT, TAT, WT, dan time quantum.</li>' +
      '<li>Menyusun Gantt chart dan menghitung TAT serta WT secara manual.</li>' +
      '<li>Menganalisis pengaruh besar kecilnya time quantum.</li>' +
    '</ul></section>';

  h += '<div class="two">' +
    '<section class="card prose"><div class="card-h"><h2>Konsep dasar</h2></div>' +
      '<p>Pada satu waktu, satu inti CPU hanya bisa menjalankan satu proses. Ketika banyak proses menunggu, sistem operasi harus memilih proses mana yang dijalankan lebih dulu. Bagian yang bertugas memilih ini disebut <b>scheduler</b>.</p>' +
      '<p>Antrean proses yang siap dijalankan disebut <b>ready queue</b>. Algoritma penjadwalan menentukan urutan proses di dalam antrean itu.</p>' +
    '</section>' +
    '<section class="card prose"><div class="card-h"><h2>Apa itu Round Robin?</h2></div>' +
      '<p>Round Robin (RR) adalah algoritma penjadwalan <b>preemptive</b>. Setiap proses mendapat jatah waktu yang sama, disebut <b>time quantum</b> (Q).</p>' +
      '<p>Jika jatah habis sebelum proses selesai, proses dihentikan sementara dan dipindah ke <b>ujung ready queue</b>. CPU lalu diberikan ke proses di depan antrean. Karena giliran berputar, algoritma ini dikenal adil.</p>' +
    '</section>' +
  '</div>';

  h += '<section class="card prose"><div class="card-h"><h2>Istilah penting</h2></div><div class="table-wrap"><table>' +
    '<thead><tr><th>Istilah</th><th>Singkatan</th><th>Arti</th></tr></thead><tbody>' +
      '<tr><td>Arrival Time</td><td class="mono">AT</td><td class="wrap">Waktu proses tiba di ready queue.</td></tr>' +
      '<tr><td>Burst Time</td><td class="mono">BT</td><td class="wrap">Total waktu CPU yang dibutuhkan proses sampai selesai.</td></tr>' +
      '<tr><td>Completion Time</td><td class="mono">CT</td><td class="wrap">Waktu proses selesai dieksekusi.</td></tr>' +
      '<tr><td>Turnaround Time</td><td class="mono">TAT</td><td class="wrap">Lama proses berada di sistem: <span class="mono">CT − AT</span>.</td></tr>' +
      '<tr><td>Waiting Time</td><td class="mono">WT</td><td class="wrap">Lama proses menunggu di ready queue: <span class="mono">TAT − BT</span>.</td></tr>' +
      '<tr><td>Time Quantum</td><td class="mono">Q</td><td class="wrap">Jatah waktu maksimum satu proses dalam sekali giliran.</td></tr>' +
    '</tbody></table></div></section>';

  h += '<section class="card prose"><div class="card-h"><h2>Langkah pengerjaan</h2><span class="sub">Urutannya perlu diikuti</span></div><ol>' +
    '<li>Urutkan proses berdasarkan arrival time, lalu masukkan proses yang sudah tiba ke ready queue.</li>' +
    '<li>Ambil proses di depan antrean. Jalankan selama <span class="mono">min(Q, sisa burst)</span>.</li>' +
    '<li>Tambahkan proses yang tiba selama eksekusi ke antrean lebih dulu.</li>' +
    '<li>Jika sisa burst masih ada, masukkan proses itu ke ujung antrean. Jika sudah nol, catat CT-nya.</li>' +
    '<li>Jika antrean kosong tetapi belum ada proses baru, CPU <b>idle</b> sampai proses berikutnya tiba.</li>' +
    '<li>Ulangi sampai semua proses selesai, lalu hitung TAT, WT, dan rata-ratanya.</li>' +
  '</ol></section>';

  h += '<section class="card prose"><div class="card-h"><h2>Contoh pengerjaan</h2><span class="sub">Quantum Q = 3</span></div>' +
    '<p>Tiga proses: P1 (AT 0, BT 5), P2 (AT 1, BT 3), P3 (AT 2, BT 8). Gantt chart hasilnya:</p>' +
    ganttStatis(hasil) +
    '<div class="sec">Langkah demi langkah</div>' + pembahasanHtml(hasil, 3) +
    '<div class="sec">Tabel hasil</div>' + tabelHasil(hasil) +
    '<div class="formula mono">TAT = CT − AT &nbsp;·&nbsp; WT = TAT − BT</div>' +
    '<div class="actions"><button type="button" class="btn primary" onclick="cobaSimulator(\'dasar\')">' + IKON_PUTAR + ' Lihat animasinya di simulator</button></div>' +
  '</section>';

  h += '<section class="card prose"><div class="card-h"><h2>Pengaruh time quantum</h2><span class="sub">Data yang sama dengan contoh di atas</span></div>' +
    '<p>Tabel berikut menjalankan data contoh dengan quantum 1 sampai 8. Perhatikan bagaimana jumlah langkah dan perpindahan proses berubah ketika quantum diperbesar.</p>' +
    tabelQuantum(proses) +
    '<ul>' +
      '<li><b>Quantum kecil:</b> giliran sering berganti, sehingga overhead perpindahan proses (context switch) bertambah.</li>' +
      '<li><b>Quantum besar:</b> perpindahan berkurang. Jika Q sama dengan atau lebih besar dari burst terbesar (di sini 8), semua proses selesai dalam satu giliran dan hasilnya sama dengan FCFS.</li>' +
    '</ul></section>';

  h += '<div class="two">' +
    '<section class="card prose"><div class="card-h"><h2>Kelebihan</h2></div><ul>' +
      '<li>Pembagian CPU adil karena setiap proses bergiliran.</li>' +
      '<li>Tidak ada proses yang menunggu tanpa batas (bebas starvation).</li>' +
      '<li>Waktu respons baik untuk sistem interaktif.</li>' +
    '</ul></section>' +
    '<section class="card prose"><div class="card-h"><h2>Kekurangan</h2></div><ul>' +
      '<li>Kinerja sangat bergantung pada pemilihan time quantum.</li>' +
      '<li>Quantum terlalu kecil menambah overhead context switch.</li>' +
      '<li>Rata-rata waktu tunggu sering lebih besar dibanding algoritma seperti SJF.</li>' +
    '</ul></section>' +
  '</div>';

  h += '<section class="card"><div class="card-h"><h2>Langkah berikutnya</h2><span class="sub">Uji pemahamanmu</span></div>' +
    '<div class="actions">' +
      '<button type="button" class="btn" onclick="cobaSimulator(\'padat\')">Coba di simulator</button>' +
      '<a class="btn" href="#/latihan">Kerjakan latihan soal</a>' +
      '<a class="btn primary" href="#/kuis">Mulai kuis</a>' +
    '</div></section>';
  return h;
}

/* ==========================================================
   LATIHAN SOAL (soal acak, dikoreksi otomatis)
   ========================================================== */
var soal = null;

function acak(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }

function buatSoal() {
  var n = acak(3, 4), p = [];
  for (var i = 0; i < n; i++) {
    p.push({ nama: 'P' + (i + 1), at: i === 0 ? 0 : acak(0, 6), bt: acak(1, 8) });
  }
  var q = acak(2, 4);
  return { q: q, hasil: hitungRoundRobin(p, q), diperiksa: false };
}

function statLatihan() {
  try {
    var s = JSON.parse(localStorage.getItem('rr-latihan'));
    if (s && typeof s.total === 'number') return s;
  } catch (e) {}
  return { total: 0, sempurna: 0 };
}
function simpanStatLatihan(s) {
  try { localStorage.setItem('rr-latihan', JSON.stringify(s)); } catch (e) {}
}

function latihanHtml() {
  return '<section class="hero compact rise"><div>' +
    '<span class="eyebrow"><i></i>Latihan soal</span>' +
    '<h2>Hitung sendiri, lalu periksa jawabanmu.</h2>' +
    '</div></section><div id="lt-area"></div>';
}

function soalBaru() {
  soal = buatSoal();
  var b = soal.hasil.baris;
  var st = statLatihan();

  var h = '<section class="card"><div class="card-h"><h2>Soal</h2><span class="sub">' +
    (st.total ? st.sempurna + ' dari ' + st.total + ' soal dijawab sempurna' : 'Belum ada soal yang diperiksa') + '</span></div>' +
    '<p class="isi-soal">Sebuah CPU menjadwalkan proses dengan algoritma <b>Round Robin</b> dan time quantum <b class="mono">Q = ' + soal.q + '</b>. ' +
    'Hitung CT, TAT, dan WT setiap proses, lalu rata-rata TAT dan WT (dua desimal). Gambar Gantt chart di kertas terlebih dulu.</p>' +
    '<div class="table-wrap"><table><thead><tr><th>Proses</th><th class="n">AT</th><th class="n">BT</th><th class="n">CT</th><th class="n">TAT</th><th class="n">WT</th></tr></thead><tbody>';
  b.forEach(function (x, i) {
    h += '<tr><td><span class="proc" style="--c: ' + PALET[i % PALET.length] + '"><span class="dot"></span>' + esc(x.nama) + '</span></td>' +
      '<td class="n">' + x.at + '</td><td class="n">' + x.bt + '</td>' +
      '<td class="n"><input class="jawab" type="text" inputmode="decimal" data-k="ct" data-i="' + i + '" aria-label="CT ' + esc(x.nama) + '"></td>' +
      '<td class="n"><input class="jawab" type="text" inputmode="decimal" data-k="tat" data-i="' + i + '" aria-label="TAT ' + esc(x.nama) + '"></td>' +
      '<td class="n"><input class="jawab" type="text" inputmode="decimal" data-k="wt" data-i="' + i + '" aria-label="WT ' + esc(x.nama) + '"></td></tr>';
  });
  h += '</tbody></table></div>' +
    '<div class="row2" style="margin-top:16px;max-width:420px">' +
      '<div><label class="f" for="lt-avgtat">Rata-rata TAT</label><input id="lt-avgtat" type="text" inputmode="decimal" data-k="avgtat"></div>' +
      '<div><label class="f" for="lt-avgwt">Rata-rata WT</label><input id="lt-avgwt" type="text" inputmode="decimal" data-k="avgwt"></div>' +
    '</div>' +
    '<div class="actions">' +
      '<button type="button" class="btn primary" onclick="periksaJawaban()">Periksa jawaban</button>' +
      '<button type="button" class="btn" onclick="lihatPembahasan()">Lihat pembahasan</button>' +
      '<button type="button" class="btn" onclick="soalBaru()">Soal baru</button>' +
    '</div>' +
    '<div id="lt-hasil" style="margin-top:16px"></div>' +
  '</section><div id="lt-bahas"></div>';

  document.getElementById('lt-area').innerHTML = h;
}

function periksaJawaban() {
  if (!soal) return;
  var b = soal.hasil.baris, benar = 0, total = 0;
  Array.prototype.forEach.call(document.querySelectorAll('#lt-area input[data-k]'), function (inp) {
    var k = inp.getAttribute('data-k');
    var i = inp.getAttribute('data-i');
    var target = k === 'avgtat' ? soal.hasil.rata_tat : (k === 'avgwt' ? soal.hasil.rata_wt : b[i][k]);
    var v = inp.value.trim().replace(',', '.');
    var ok = v !== '' && !isNaN(Number(v)) && Math.abs(Number(v) - target) < 0.011;
    inp.classList.toggle('ok', ok);
    inp.classList.toggle('bad', !ok);
    total++;
    if (ok) benar++;
  });

  var sempurna = benar === total;
  var pesan = sempurna
    ? '<div class="alert ok">Semua jawaban benar (' + benar + ' dari ' + total + '). Coba soal baru untuk berlatih lagi.</div>'
    : '<div class="alert info">Benar ' + benar + ' dari ' + total + ' isian. Isian bertanda merah masih salah. Perbaiki, atau buka pembahasan untuk melihat langkahnya.</div>';
  document.getElementById('lt-hasil').innerHTML = pesan;

  if (!soal.diperiksa) {
    soal.diperiksa = true;
    var st = statLatihan();
    st.total++;
    if (sempurna) st.sempurna++;
    simpanStatLatihan(st);
  }
}

function lihatPembahasan() {
  if (!soal) return;
  document.getElementById('lt-bahas').innerHTML =
    '<section class="card"><div class="card-h"><h2>Pembahasan</h2><span class="sub">Q = ' + soal.q + '</span></div>' +
    '<div class="sec" style="margin-top:0">Gantt chart</div>' + ganttStatis(soal.hasil) +
    '<div class="sec">Langkah demi langkah</div>' + pembahasanHtml(soal.hasil, soal.q) +
    '<div class="sec">Tabel jawaban</div>' + tabelHasil(soal.hasil) +
    '</section>';
  document.getElementById('lt-bahas').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/* ==========================================================
   KUIS (pilihan ganda, ada penjelasan tiap soal)
   Opsi pertama pada setiap soal adalah jawaban benar; urutannya diacak saat tampil.
   ========================================================== */
var BANK_KUIS = [
  { t: 'Round Robin termasuk jenis penjadwalan yang mana?',
    o: ['Preemptive', 'Non-preemptive', 'Tanpa antrean', 'Hanya berdasarkan prioritas tertinggi'],
    p: 'Proses dapat dihentikan paksa (preempt) ketika time quantum habis, lalu CPU diberikan ke proses berikutnya.' },
  { t: 'Ready queue pada Round Robin diatur dengan prinsip apa?',
    o: ['FIFO: yang masuk lebih dulu dilayani lebih dulu', 'LIFO: yang masuk terakhir dilayani lebih dulu', 'Burst terpendek dilayani lebih dulu', 'Prioritas tertinggi dilayani lebih dulu'],
    p: 'Antrean berjalan FIFO dan berputar: proses yang belum selesai ditaruh di ujung antrean.' },
  { t: 'Apa yang terjadi pada proses yang quantum-nya habis tetapi burst-nya belum selesai?',
    o: ['Kembali ke ujung ready queue', 'Dihentikan secara permanen', 'Tetap berjalan sampai selesai', 'Dipindah ke depan antrean'],
    p: 'Proses di-preempt dan menunggu giliran berikutnya dari ujung antrean.' },
  { t: 'Rumus Turnaround Time (TAT) adalah...',
    o: ['TAT = CT − AT', 'TAT = CT − BT', 'TAT = AT − CT', 'TAT = WT − BT'],
    p: 'TAT adalah selisih waktu selesai (CT) dengan waktu tiba (AT).' },
  { t: 'Rumus Waiting Time (WT) adalah...',
    o: ['WT = TAT − BT', 'WT = TAT + BT', 'WT = CT + AT', 'WT = BT − TAT'],
    p: 'Waktu tunggu adalah lama berada di sistem (TAT) dikurangi waktu yang benar-benar dipakai CPU (BT).' },
  { t: 'Jika time quantum lebih besar dari burst time terbesar, Round Robin berperilaku seperti...',
    o: ['FCFS', 'Shortest Job First', 'Priority Scheduling', 'Multilevel Queue'],
    p: 'Setiap proses selesai dalam satu giliran, sehingga urutannya sama dengan FCFS.' },
  { t: 'Apa dampak utama time quantum yang terlalu kecil?',
    o: ['Perpindahan proses terlalu sering sehingga overhead meningkat', 'Proses tidak pernah mendapat CPU', 'Antrean selalu kosong', 'Waktu tunggu selalu nol'],
    p: 'Setiap perpindahan proses (context switch) memakan waktu, jadi giliran yang terlalu singkat membuang waktu CPU.' },
  { t: 'Time quantum = 3 dan sisa burst sebuah proses = 2. Berapa lama proses berjalan pada giliran itu?',
    o: ['2 satuan waktu', '3 satuan waktu', '5 satuan waktu', '1 satuan waktu'],
    p: 'Durasi = min(Q, sisa) = min(3, 2) = 2. Proses selesai sebelum quantum habis.' },
  { t: 'Q = 3 dengan P1 (AT 0, BT 5), P2 (AT 1, BT 3), P3 (AT 2, BT 8). Berapa CT P2?',
    o: ['6', '9', '11', '14'],
    p: 'Urutan awal: P1 jalan 0–3, lalu P2 jalan 3–6 dan selesai karena burst-nya 3. Maka CT P2 = 6.' },
  { t: 'Sebuah proses baru tiba ketika proses lain sedang berjalan. Saat quantum proses itu habis, siapa yang masuk antrean lebih dulu?',
    o: ['Proses baru, lalu proses yang belum selesai menyusul', 'Proses yang belum selesai, lalu proses baru', 'Proses baru menunggu sampai antrean kosong', 'Proses baru langsung merebut CPU'],
    p: 'Aturan yang dipakai di simulator ini: proses yang tiba selama eksekusi dimasukkan ke antrean lebih dulu, baru proses yang belum selesai.' },
  { t: 'Mengapa Round Robin dianggap adil?',
    o: ['Setiap proses mendapat jatah CPU bergantian dengan batas waktu yang sama', 'Proses terpendek selalu didahulukan', 'Proses berprioritas tinggi tidak pernah menunggu', 'Proses yang datang paling akhir dilayani lebih dulu'],
    p: 'Giliran berputar dengan jatah sama, sehingga tidak ada proses yang terus-menerus dilewati.' }
];

var kuis = null;

function acakUrut(arr) {
  var a = arr.slice();
  for (var i = a.length - 1; i > 0; i--) {
    var j = Math.floor(Math.random() * (i + 1));
    var t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}

function kuisHtml() {
  return '<section class="hero compact rise"><div>' +
    '<span class="eyebrow"><i></i>Kuis</span>' +
    '<h2>Uji pemahamanmu tentang Round Robin.</h2>' +
    '</div></section><div id="kuis-area"></div>';
}

function mulaiKuis() {
  kuis = { urut: acakUrut(BANK_KUIS), i: 0, skor: 0, salah: [], opsi: [], terkunci: false };
  tampilSoalKuis();
}

function tampilSoalKuis() {
  var s = kuis.urut[kuis.i];
  kuis.opsi = acakUrut(s.o);
  kuis.terkunci = false;
  var total = kuis.urut.length;

  var h = '<section class="card"><div class="card-h"><h2>Soal ' + (kuis.i + 1) + ' dari ' + total + '</h2>' +
    '<span class="sub">Skor sementara: ' + kuis.skor + '</span></div>' +
    '<div class="progress" style="margin:0 0 18px"><div style="width:' + (kuis.i / total * 100) + '%"></div></div>' +
    '<p class="isi-soal">' + esc(s.t) + '</p><div id="kuis-opsi">';
  kuis.opsi.forEach(function (o, idx) {
    h += '<button type="button" class="opsi" onclick="pilihJawaban(' + idx + ')">' + esc(o) + '</button>';
  });
  h += '</div><div id="kuis-umpan"></div></section>';
  document.getElementById('kuis-area').innerHTML = h;
}

function pilihJawaban(idx) {
  if (kuis.terkunci) return;
  kuis.terkunci = true;
  var s = kuis.urut[kuis.i];
  var benarTeks = s.o[0];
  var benar = kuis.opsi[idx] === benarTeks;
  if (benar) { kuis.skor++; } else { kuis.salah.push(s); }

  Array.prototype.forEach.call(document.querySelectorAll('#kuis-opsi .opsi'), function (btn, k) {
    btn.disabled = true;
    if (kuis.opsi[k] === benarTeks) btn.classList.add('benar');
    else if (k === idx) btn.classList.add('salah');
  });

  var terakhir = kuis.i === kuis.urut.length - 1;
  document.getElementById('kuis-umpan').innerHTML =
    '<div class="penjelasan ' + (benar ? 'p-ok' : 'p-bad') + '"><b>' + (benar ? 'Benar.' : 'Belum tepat.') + '</b> ' + esc(s.p) + '</div>' +
    '<div class="actions"><button type="button" class="btn primary" onclick="lanjutKuis()">' + (terakhir ? 'Lihat hasil' : 'Soal berikutnya') + '</button></div>';
}

function lanjutKuis() {
  kuis.i++;
  if (kuis.i >= kuis.urut.length) { hasilKuis(); } else { tampilSoalKuis(); }
}

function hasilKuis() {
  var total = kuis.urut.length;
  var persen = Math.round(kuis.skor / total * 100);
  var terbaik = 0;
  try { terbaik = parseInt(localStorage.getItem('rr-kuis-terbaik') || '0', 10) || 0; } catch (e) {}
  var rekorBaru = kuis.skor > terbaik;
  if (rekorBaru) { try { localStorage.setItem('rr-kuis-terbaik', String(kuis.skor)); } catch (e) {} terbaik = kuis.skor; }

  var komentar = persen === 100 ? 'Sempurna. Pemahamanmu tentang Round Robin sudah kuat.'
    : persen >= 70 ? 'Bagus. Tinjau lagi soal yang salah di bawah agar makin mantap.'
    : 'Pelajari lagi materinya, lalu ulangi kuis ini.';

  var h = '<section class="card"><div class="card-h"><h2>Hasil kuis</h2><span class="sub">Skor terbaik: ' + terbaik + ' dari ' + total + '</span></div>' +
    '<div class="stats" style="grid-template-columns:repeat(2,1fr);max-width:420px">' +
      '<div class="tile" style="--c:#10b981"><div class="k">Benar</div><div class="v mono">' + kuis.skor + ' / ' + total + '</div></div>' +
      '<div class="tile" style="--c:#7c83ff"><div class="k">Nilai</div><div class="v mono">' + persen + '</div></div>' +
    '</div>' +
    '<p class="isi-soal">' + komentar + (rekorBaru ? ' Ini skor terbaikmu sejauh ini.' : '') + '</p>';

  if (kuis.salah.length) {
    h += '<div class="sec">Soal yang perlu ditinjau</div><ul class="log" style="max-height:none">';
    kuis.salah.forEach(function (s) {
      h += '<li><div class="lb"><div class="lh">' + esc(s.t) + '</div>' +
        '<span class="lf ok">Jawaban: <b>' + esc(s.o[0]) + '</b></span>' +
        '<span class="lf">' + esc(s.p) + '</span></div></li>';
    });
    h += '</ul>';
  }
  h += '<div class="actions">' +
    '<button type="button" class="btn primary" onclick="mulaiKuis()">Ulangi kuis</button>' +
    '<a class="btn" href="#/materi">Buka materi</a>' +
    '<a class="btn" href="#/latihan">Latihan soal</a>' +
    '</div></section>';
  document.getElementById('kuis-area').innerHTML = h;
  window.scrollTo(0, 0);
}