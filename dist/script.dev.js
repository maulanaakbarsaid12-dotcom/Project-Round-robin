"use strict";

/* ==========================================================
   Round Robin Scheduler (media pembelajaran) — HTML + CSS + JavaScript murni
   Pengganti Laravel: riwayat disimpan di localStorage browser
   ========================================================== */
var PALET = ['#7c83ff', '#22d3ee', '#f59e0b', '#10b981', '#f472b6', '#a78bfa', '#fb923c', '#2dd4bf', '#f43f5e', '#84cc16'];
var BARIS_AWAL = [{
  nama: 'P1',
  at: 0,
  bt: 5
}, {
  nama: 'P2',
  at: 1,
  bt: 3
}, {
  nama: 'P3',
  at: 2,
  bt: 8
}];
var CONTOH = {
  dasar: {
    q: 3,
    p: [['P1', 0, 5], ['P2', 1, 3], ['P3', 2, 8]]
  },
  idle: {
    q: 2,
    p: [['P1', 0, 2], ['P2', 10, 3], ['P3', 11, 4]]
  },
  padat: {
    q: 3,
    p: [['P1', 0, 8], ['P2', 1, 4], ['P3', 2, 9], ['P4', 3, 5], ['P5', 4, 2]]
  }
};
var rowN = 0;
var stopSim = null;
var flash = null;
/* ---------- Tema ---------- */

function toggleTheme() {
  var h = document.documentElement;
  var t = h.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
  h.setAttribute('data-theme', t);

  try {
    localStorage.setItem('rr-theme', t);
  } catch (e) {}
}
/* ---------- Util ---------- */


function esc(s) {
  return String(s).replace(/[&<>"']/g, function (c) {
    return {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[c];
  });
}

function bulat(x, d) {
  var f = Math.pow(10, d);
  return Math.round((x + Number.EPSILON) * f) / f;
}

function dua(n) {
  return n < 10 ? '0' + n : String(n);
}

function formatWaktu(iso) {
  var d = new Date(iso);
  return dua(d.getDate()) + '/' + dua(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + dua(d.getHours()) + ':' + dua(d.getMinutes());
}

function pergi(hash) {
  if ((location.hash || '#/') === hash) {
    tampil();
  } else {
    location.hash = hash;
  }
}
/* ---------- Penyimpanan riwayat (pengganti database) ---------- */


var KUNCI = 'rr-simulasi';
var DB = {
  items: [],
  next: 1
};

function muatDB() {
  try {
    var raw = localStorage.getItem(KUNCI);

    if (raw) {
      var d = JSON.parse(raw);

      if (d && Array.isArray(d.items)) {
        DB = {
          items: d.items,
          next: d.next || 1
        };
      }
    }
  } catch (e) {}
}

function simpanDB() {
  try {
    localStorage.setItem(KUNCI, JSON.stringify(DB));
  } catch (e) {}
}
/* ---------- Algoritma Round Robin ---------- */


function hitungRoundRobin(proses, quantum) {
  proses = proses.slice().sort(function (a, b) {
    return a.at - b.at;
  });
  var n = proses.length;
  var sisa = proses.map(function (p) {
    return p.bt;
  });
  var ct = [];
  var queue = [];
  var gantt = [];
  var waktu = 0,
      next = 0,
      selesai = 0;

  while (selesai < n) {
    while (next < n && proses[next].at <= waktu) {
      queue.push(next++);
    } // CPU idle: belum ada proses yang datang


    if (queue.length === 0) {
      var mulaiIdle = waktu;
      waktu = proses[next].at;

      while (next < n && proses[next].at <= waktu) {
        queue.push(next++);
      }

      gantt.push({
        idx: null,
        nama: 'Idle',
        mulai: mulaiIdle,
        selesai: waktu,
        queue: queue.slice()
      });
      continue;
    }

    var i = queue.shift();
    var jalan = Math.min(quantum, sisa[i]);
    var mulai = waktu;
    waktu += jalan;
    sisa[i] -= jalan; // proses yang datang selama eksekusi masuk antrean lebih dulu

    while (next < n && proses[next].at <= waktu) {
      queue.push(next++);
    }

    if (sisa[i] > 0) {
      queue.push(i);
    } else {
      ct[i] = waktu;
      selesai++;
    }

    gantt.push({
      idx: i,
      nama: proses[i].nama,
      mulai: mulai,
      selesai: waktu,
      queue: queue.slice()
    });
  }

  var baris = proses.map(function (p, i) {
    var tat = ct[i] - p.at;
    return {
      nama: p.nama,
      at: p.at,
      bt: p.bt,
      ct: ct[i],
      tat: tat,
      wt: tat - p.bt
    };
  });
  var jumlahTat = 0,
      jumlahWt = 0;
  baris.forEach(function (b) {
    jumlahTat += b.tat;
    jumlahWt += b.wt;
  });
  return {
    baris: baris,
    gantt: gantt,
    rata_tat: bulat(jumlahTat / n, 2),
    rata_wt: bulat(jumlahWt / n, 2),
    total: waktu
  };
}
/* ---------- Validasi input ---------- */


function bilanganBulat(v, min, max) {
  if (v === '' || v === null || v === undefined) return false;
  var x = Number(v);
  return Number.isInteger(x) && x >= min && x <= max;
}

function validasi(quantum, rows) {
  var err = [];
  if (!bilanganBulat(quantum, 1, 100)) err.push('Time quantum harus berupa bilangan bulat antara 1 dan 100.');
  if (rows.length < 1 || rows.length > 15) err.push('Jumlah proses harus antara 1 dan 15.');
  rows.forEach(function (r, i) {
    var no = i + 1;
    if (!r.nama.trim() || r.nama.length > 20) err.push('Nama proses pada baris ' + no + ' wajib diisi (maksimal 20 karakter).');
    if (!bilanganBulat(r.at, 0, 1000)) err.push('Arrival pada baris ' + no + ' harus bilangan bulat antara 0 dan 1000.');
    if (!bilanganBulat(r.bt, 1, 200)) err.push('Burst pada baris ' + no + ' harus bilangan bulat antara 1 dan 200.');
  });
  return err;
}
/* ---------- Form: tambah / isi baris ---------- */


function barisHtml(nama, at, bt) {
  return '<div class="prow">' + '<input data-f="nama" value="' + esc(nama) + '" maxlength="20" required>' + '<input data-f="at" type="number" min="0" max="1000" value="' + esc(at) + '" required>' + '<input data-f="bt" type="number" min="1" max="200" value="' + esc(bt) + '" required>' + '<button type="button" class="btn danger x" title="Hapus" onclick="this.closest(\'.prow\').remove()">&times;</button>' + '</div>';
}

function tambahBaris(nama, at, bt) {
  document.getElementById('rows').insertAdjacentHTML('beforeend', barisHtml(nama, at, bt));
  rowN++;
}

function tambahProses() {
  tambahBaris('P' + (document.querySelectorAll('.prow').length + 1), 0, 1);
}

function isiContoh(key) {
  if (!key || !CONTOH[key]) return;
  document.getElementById('quantum').value = CONTOH[key].q;
  document.getElementById('rows').innerHTML = '';
  rowN = 0;
  CONTOH[key].p.forEach(function (r) {
    tambahBaris(r[0], r[1], r[2]);
  });
}

function kirimForm(e) {
  e.preventDefault();
  var quantum = document.getElementById('quantum').value;
  var rows = Array.prototype.map.call(document.querySelectorAll('.prow'), function (r) {
    return {
      nama: r.querySelector('[data-f="nama"]').value,
      at: r.querySelector('[data-f="at"]').value,
      bt: r.querySelector('[data-f="bt"]').value
    };
  });
  var box = document.getElementById('err-box');
  var err = validasi(quantum, rows);

  if (err.length) {
    box.innerHTML = '<div class="alert err">' + err.map(function (m) {
      return '<div>' + esc(m) + '</div>';
    }).join('') + '</div>';
    return;
  }

  box.innerHTML = '';
  var proses = rows.map(function (r) {
    return {
      nama: r.nama,
      at: parseInt(r.at, 10),
      bt: parseInt(r.bt, 10)
    };
  });
  var q = parseInt(quantum, 10);
  var hasil = hitungRoundRobin(proses, q);
  var simulasi = {
    id: DB.next++,
    quantum: q,
    proses: proses,
    hasil: hasil,
    rata_tat: hasil.rata_tat,
    rata_wt: hasil.rata_wt,
    total_waktu: hasil.total,
    created_at: new Date().toISOString()
  };
  DB.items.push(simulasi);
  simpanDB();
  pergi('#/simulasi/' + simulasi.id);
}
/* ---------- Riwayat: hapus ---------- */


function hapusSatu(id) {
  if (!confirm('Hapus riwayat ini?')) return;
  DB.items = DB.items.filter(function (s) {
    return s.id !== id;
  });
  simpanDB();
  flash = {
    type: 'ok',
    text: 'Riwayat simulasi dihapus.'
  };
  pergi('#/');
}

function hapusSemua() {
  if (!confirm('Hapus semua riwayat simulasi?')) return;
  DB = {
    items: [],
    next: 1
  };
  simpanDB();
  flash = {
    type: 'ok',
    text: 'Semua riwayat simulasi dihapus.'
  };
  pergi('#/');
}
/* ---------- Potongan tampilan ---------- */


var IKON_PUTAR = '<svg width="16" height="16" viewBox="0 0 24 24"><path fill="currentColor" d="M8 5v14l11-7z"/></svg>';

function heroHtml(adaHasil) {
  return '<section class="hero rise' + (adaHasil ? ' compact' : '') + '">' + '<div>' + '<span class="eyebrow"><i></i>Penjadwalan CPU</span>' + '<h2>Lihat <span class="grad">Round Robin</span> bekerja, langkah demi langkah.</h2>' + '<p>Masukkan proses dan time quantum, lalu saksikan CPU membagi waktu secara adil ke setiap proses lewat animasi interaktif lengkap dengan Gantt chart dan log eksekusi.</p>' + '<div class="hero-chips">' + '<span><b>01</b> Isi proses</span>' + '<span><b>02</b> Atur quantum</span>' + '<span><b>03</b> Tonton simulasinya</span>' + '</div>' + '</div>' + '<div class="orbit" aria-hidden="true">' + '<div class="ring"><i style="--c:#7c83ff"></i><i style="--c:#22d3ee"></i><i style="--c:#f472b6"></i></div>' + '<div class="ring r2"></div>' + '<div class="core-mini">CPU</div>' + '</div>' + '</section>';
}

function konfigurasiHtml(quantum, rows) {
  return '<section class="card rise" style="--d:.08s">' + '<div class="card-h">' + '<h2>' + '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/></svg>' + ' Konfigurasi' + '</h2>' + '<span class="sub">Atur proses &amp; quantum</span>' + '</div>' + '<div id="err-box"></div>' + '<form id="form-rr" novalidate>' + '<div class="row2">' + '<div>' + '<label class="f" for="quantum">Time Quantum</label>' + '<input id="quantum" type="number" min="1" max="100" value="' + esc(quantum) + '" required>' + '</div>' + '<div>' + '<label class="f" for="contoh">Contoh data</label>' + '<select id="contoh" onchange="isiContoh(this.value); this.value=\'\';">' + '<option value="">Pilih…</option>' + '<option value="dasar">Soal dasar (3 proses)</option>' + '<option value="idle">Ada CPU idle</option>' + '<option value="padat">5 proses padat</option>' + '</select>' + '</div>' + '</div>' + '<div class="phead"><span>Proses</span><span>Arrival</span><span>Burst</span><span></span></div>' + '<div id="rows">' + rows.map(function (p) {
    return barisHtml(p.nama, p.at, p.bt);
  }).join('') + '</div>' + '<div class="hint">Arrival = waktu kedatangan proses. Burst = lama waktu eksekusi yang dibutuhkan.</div>' + '<div class="actions">' + '<button type="button" class="btn" onclick="tambahProses()">+ Proses</button>' + '<button type="submit" class="btn primary">' + IKON_PUTAR + ' Jalankan Simulasi</button>' + '</div>' + '</form>' + '</section>';
}

function simulasiHtml(hasil, quantum) {
  var h = '<section class="card rise" style="--d:.16s">';

  if (!hasil) {
    return h + '<div class="empty-state">' + '<svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 4v5h-5"/></svg>' + '<div>Atur proses dan quantum di panel kiri,<br>atau pilih <strong>Contoh data</strong>, lalu tekan <strong>Jalankan Simulasi</strong>.</div>' + '</div></section>';
  }

  var nG = hasil.gantt.length;
  h += '<div class="card-h"><h2>' + '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="5" width="14" height="14" rx="3"/><path d="M9 1v4M15 1v4M9 19v4M15 19v4M1 9h4M1 15h4M19 9h4M19 15h4"/></svg>' + ' Simulasi Eksekusi</h2>' + '<span class="sub">' + hasil.baris.length + ' proses · ' + nG + ' langkah</span></div>';
  h += '<div class="stage-top">' + '<div class="core" id="core" style="--p:0;--c:' + PALET[0] + '">' + '<div class="core-in"><div class="core-k">CPU</div><div class="core-v mono" id="st-cpu">—</div></div>' + '</div>' + '<div class="stage-info">' + '<div class="tiles">' + '<div class="tile"><div class="k">Waktu</div><div class="v mono"><span id="st-time">0</span><span class="muted" style="font-size:.8rem"> / ' + hasil.total + '</span></div></div>' + '<div class="tile"><div class="k">Langkah</div><div class="v mono" id="st-step">0 / ' + nG + '</div></div>' + '<div class="tile"><div class="k">Quantum</div><div class="v mono">' + quantum + '</div></div>' + '</div>' + '<div class="sec">Ready queue</div>' + '<div class="chips mono" id="queue"></div>' + '</div>' + '</div>';
  h += '<div class="sec">Sisa burst time</div>';
  hasil.baris.forEach(function (b, i) {
    h += '<div class="pb" id="pb-' + i + '" style="--c: ' + PALET[i % PALET.length] + '">' + '<div class="name"><span class="dot"></span>' + esc(b.nama) + '</div>' + '<div class="track"><div class="bar"></div></div>' + '<div class="num mono">' + b.bt + ' / ' + b.bt + '</div>' + '<div class="badge">Menunggu</div>' + '</div>';
  });
  h += '<div class="sec">Gantt chart</div><div class="gantt-track"><div class="gantt" id="gantt">';
  hasil.gantt.forEach(function (g) {
    var lebar = bulat((g.selesai - g.mulai) / hasil.total * 100, 4);
    var warna = g.idx === null ? '#475569' : PALET[g.idx % PALET.length];
    h += '<div class="blok' + (g.idx === null ? ' idle' : '') + '" style="width: ' + lebar + '%; --c: ' + warna + '">' + '<div class="fill"></div><span class="label mono">' + esc(g.nama) + '</span></div>';
  });
  h += '</div><div class="playhead" id="playhead"></div></div>';
  h += '<div class="ticks mono">';
  hasil.gantt.forEach(function (g, k) {
    h += '<span class="tick' + (k === 0 ? ' first' : '') + '" style="left: ' + bulat(g.mulai / hasil.total * 100, 4) + '%">' + g.mulai + '</span>';
  });
  h += '<span class="tick last" style="left: 100%">' + hasil.total + '</span></div>';
  h += '<div class="progress"><div id="progress-fill"></div></div>' + '<div class="controls">' + '<button type="button" class="btn icon" id="btn-reset" title="Ulang dari awal"><svg width="16" height="16" viewBox="0 0 24 24"><path fill="currentColor" d="M12 5V1L7 6l5 5V7a6 6 0 1 1-6 6H4a8 8 0 1 0 8-8z"/></svg></button>' + '<button type="button" class="btn icon" id="btn-prev" title="Langkah sebelumnya"><svg width="16" height="16" viewBox="0 0 24 24"><path fill="currentColor" d="M6 6h2v12H6zm3.5 6 8.5 6V6z"/></svg></button>' + '<button type="button" class="btn primary" id="btn-play"></button>' + '<button type="button" class="btn icon" id="btn-next" title="Langkah berikutnya"><svg width="16" height="16" viewBox="0 0 24 24"><path fill="currentColor" d="M16 6h2v12h-2zM6 18l8.5-6L6 6z"/></svg></button>' + '<button type="button" class="btn icon" id="btn-end" title="Lewati ke hasil"><svg width="16" height="16" viewBox="0 0 24 24"><path fill="currentColor" d="M4 18l8.5-6L4 6v12zm9-12v12l8.5-6L13 6z"/></svg></button>' + '<span class="grow"></span>' + '<label class="sub" for="speed">Kecepatan</label>' + '<select id="speed">' + '<option value="0.5">0.5&times;</option>' + '<option value="1" selected>1&times;</option>' + '<option value="2">2&times;</option>' + '<option value="4">4&times;</option>' + '</select>' + '</div>' + '<div class="sec">Log eksekusi</div>' + '<ul class="log" id="log"></ul>' + '</section>';
  return h;
}

function hasilHtml(hasil) {
  var maxWt = hasil.baris[0],
      minWt = hasil.baris[0];
  hasil.baris.forEach(function (b) {
    if (b.wt > maxWt.wt) maxWt = b;
    if (b.wt < minWt.wt) minWt = b;
  });
  var nG = hasil.gantt.length;
  var h = '<section class="card" id="hasil" hidden>' + '<div class="card-h"><h2>Hasil Perhitungan</h2><span class="sub">Simulasi selesai</span></div>' + '<div class="stats">' + '<div class="tile" style="--c:#7c83ff"><div class="k">Rata-rata TAT</div><div class="v mono"><span data-target="' + hasil.rata_tat + '" data-dec="2">' + hasil.rata_tat + '</span></div></div>' + '<div class="tile" style="--c:#22d3ee"><div class="k">Rata-rata WT</div><div class="v mono"><span data-target="' + hasil.rata_wt + '" data-dec="2">' + hasil.rata_wt + '</span></div></div>' + '<div class="tile" style="--c:#f59e0b"><div class="k">Total waktu</div><div class="v mono"><span data-target="' + hasil.total + '" data-dec="0">' + hasil.total + '</span></div></div>' + '<div class="tile" style="--c:#f472b6"><div class="k">Langkah eksekusi</div><div class="v mono"><span data-target="' + nG + '" data-dec="0">' + nG + '</span></div></div>' + '</div>' + '<div class="insights">' + '<span>Waktu tunggu terlama: <b>' + esc(maxWt.nama) + '</b> (' + maxWt.wt + ')</span>' + '<span>Waktu tunggu terpendek: <b>' + esc(minWt.nama) + '</b> (' + minWt.wt + ')</span>' + '</div>' + '<div class="table-wrap"><table>' + '<thead><tr><th>Proses</th><th class="n">AT</th><th class="n">BT</th><th class="n">CT</th><th class="n">TAT</th><th class="n">WT</th></tr></thead><tbody>';
  hasil.baris.forEach(function (b, i) {
    h += '<tr><td><span class="proc" style="--c: ' + PALET[i % PALET.length] + '"><span class="dot"></span>' + esc(b.nama) + '</span></td>' + '<td class="n">' + b.at + '</td><td class="n">' + b.bt + '</td>' + '<td class="n">' + b.ct + '</td><td class="n">' + b.tat + '</td><td class="n">' + b.wt + '</td></tr>';
  });
  h += '</tbody><tfoot><tr><td colspan="4">Rata-rata</td><td class="n">' + hasil.rata_tat + '</td><td class="n">' + hasil.rata_wt + '</td></tr></tfoot>' + '</table></div>' + '<div class="formula mono">TAT = CT − AT &nbsp;·&nbsp; WT = TAT − BT</div>' + '</section>';
  return h;
}

function riwayatHtml(riwayat, aktif) {
  var h = '<section class="card rise" style="--d:.24s"><div class="card-h"><div>' + '<h2><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg> Riwayat Simulasi</h2>' + '<span class="sub">10 simulasi terakhir</span></div>';

  if (riwayat.length) {
    h += '<button type="button" class="btn sm danger" onclick="hapusSemua()">Hapus semua</button>';
  }

  h += '</div>';

  if (!riwayat.length) {
    return h + '<div class="empty-state">Belum ada riwayat. Jalankan simulasi pertama Anda.</div></section>';
  }

  h += '<div class="table-wrap"><table><thead><tr><th>ID</th><th>Waktu</th><th class="n">Quantum</th><th class="n">Proses</th><th class="n">Avg TAT</th><th class="n">Avg WT</th><th class="n">Total</th><th></th></tr></thead><tbody>';
  riwayat.forEach(function (r) {
    h += '<tr class="' + (aktif && aktif.id === r.id ? 'aktif' : '') + '">' + '<td class="mono">#' + r.id + '</td>' + '<td>' + formatWaktu(r.created_at) + '</td>' + '<td class="n"><span class="qbadge">Q=' + r.quantum + '</span></td>' + '<td class="n">' + r.proses.length + '</td>' + '<td class="n">' + r.rata_tat + '</td>' + '<td class="n">' + r.rata_wt + '</td>' + '<td class="n">' + r.total_waktu + '</td>' + '<td><div class="row-actions">' + '<a class="btn sm" href="#/simulasi/' + r.id + '">Lihat</a>' + '<button type="button" class="btn sm danger" onclick="hapusSatu(' + r.id + ')">Hapus</button>' + '</div></td></tr>';
  });
  return h + '</tbody></table></div></section>';
}
/* ---------- Render halaman (pengganti routes + controller + blade) ---------- */


function tampil() {
  if (stopSim) {
    stopSim();
    stopSim = null;
  }

  var halaman = (location.hash || '').replace(/^#\//, '');
  setNav(halaman);

  if (halaman === 'materi' || halaman === 'latihan' || halaman === 'kuis') {
    tampilBelajar(halaman);
    return;
  }

  var m = (location.hash || '').match(/^#\/simulasi\/(\d+)$/);
  var aktif = null;

  if (m) {
    var id = parseInt(m[1], 10);
    aktif = DB.items.filter(function (s) {
      return s.id === id;
    })[0] || null;

    if (!aktif) {
      flash = {
        type: 'err',
        text: 'Simulasi #' + id + ' tidak ditemukan.'
      };
      pergi('#/');
      return;
    }
  }

  var riwayat = DB.items.slice().sort(function (a, b) {
    return b.id - a.id;
  }).slice(0, 10);
  var rows = aktif ? aktif.proses : BARIS_AWAL;
  var quantum = aktif ? aktif.quantum : 3;
  var hasil = aktif ? aktif.hasil : null;
  var h = heroHtml(!!hasil);

  if (flash) {
    h += '<div class="alert ' + flash.type + '">' + esc(flash.text) + '</div>';
    flash = null;
  }

  h += '<div class="layout">' + konfigurasiHtml(quantum, rows) + simulasiHtml(hasil, quantum) + '</div>';
  if (hasil) h += hasilHtml(hasil);
  h += riwayatHtml(riwayat, aktif);
  h += footerHtml();
  if (hasil) h += '<canvas id="confetti"></canvas>';
  document.getElementById('app').innerHTML = h;
  rowN = rows.length;
  document.getElementById('form-rr').addEventListener('submit', kirimForm);
  window.scrollTo(0, 0);

  if (contohTertunda) {
    isiContoh(contohTertunda);
    contohTertunda = null;
  }

  if (hasil) stopSim = jalankanSimulasi(hasil, quantum);
}
/* ---------- Animasi simulasi (langkah demi langkah) ---------- */


function jalankanSimulasi(DATA, QUANTUM) {
  var steps = DATA.gantt;
  var baris = DATA.baris;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var blocks = Array.prototype.slice.call(document.querySelectorAll('#gantt .blok'));
  var el = {
    time: document.getElementById('st-time'),
    cpu: document.getElementById('st-cpu'),
    core: document.getElementById('core'),
    step: document.getElementById('st-step'),
    queue: document.getElementById('queue'),
    head: document.getElementById('playhead'),
    prog: document.getElementById('progress-fill'),
    hasil: document.getElementById('hasil'),
    play: document.getElementById('btn-play'),
    speed: document.getElementById('speed'),
    log: document.getElementById('log')
  };
  var ICON_PLAY = '<svg width="16" height="16" viewBox="0 0 24 24"><path fill="currentColor" d="M8 5v14l11-7z"/></svg>';
  var ICON_PAUSE = '<svg width="16" height="16" viewBox="0 0 24 24"><path fill="currentColor" d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>';
  var LABEL = {
    wait: 'Menunggu',
    ready: 'Antre',
    run: 'Berjalan',
    done: 'Selesai'
  };
  var n = 0,
      playing = false,
      timer = null,
      raf = null,
      startTimer = null,
      revealed = false,
      logCount = 0;
  var initialQueue = [];
  baris.forEach(function (b, i) {
    if (b.at <= 0) initialQueue.push(i);
  });

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      }[c];
    });
  }

  function warna(g) {
    return g.idx === null ? '#64748b' : PALET[g.idx % PALET.length];
  }

  function durMs(i) {
    var unit = steps[i].selesai - steps[i].mulai;
    return Math.max(160, unit * 400 / Number(el.speed.value));
  }

  function sisaPada(k) {
    var s = baris.map(function (b) {
      return b.bt;
    });

    for (var i = 0; i < k; i++) {
      if (steps[i].idx !== null) s[steps[i].idx] -= steps[i].selesai - steps[i].mulai;
    }

    return s;
  }

  function setTime(t) {
    el.time.textContent = Math.round(t);
    el.head.style.left = t / DATA.total * 100 + '%';
  }

  function setBar(i, sisa, key) {
    var row = document.getElementById('pb-' + i);
    var b = baris[i];
    var v = Math.max(0, sisa);
    row.querySelector('.bar').style.width = v / b.bt * 100 + '%';
    row.querySelector('.num').textContent = Math.round(v) + ' / ' + b.bt;
    row.classList.toggle('running', key === 'run');
    var badge = row.querySelector('.badge');
    badge.textContent = LABEL[key];
    badge.className = 'badge s-' + key;
  }

  function drawQueue(list) {
    if (!list.length) {
      el.queue.innerHTML = '<span class="empty">kosong</span>';
      return;
    }

    el.queue.innerHTML = list.map(function (i) {
      return '<span class="chip" style="--c:' + PALET[i % PALET.length] + '">' + esc(baris[i].nama) + '</span>';
    }).join('<span class="arrow">›</span>');
  }

  function cpuRun(g) {
    el.core.style.setProperty('--c', warna(g));
    el.core.classList.add('active');
    el.cpu.textContent = g.idx === null ? 'IDLE' : g.nama;
  }

  function cpuRest(k) {
    el.core.classList.remove('active');
    el.core.style.setProperty('--p', 0);
    el.cpu.textContent = k >= steps.length ? '✓' : '—';
  } // ----- Log eksekusi (dengan rumus pengerjaan) -----


  function logHtml(i, isNew) {
    var g = steps[i];
    var dur = g.selesai - g.mulai;
    var rentang = 't=' + g.mulai + '→' + g.selesai;
    var antre = g.queue.length ? g.queue.map(function (x) {
      return esc(baris[x].nama);
    }).join(' → ') : 'kosong';
    var isi;

    if (g.idx === null) {
      isi = '<div class="lh">CPU idle, menunggu proses berikutnya datang</div>' + '<span class="lf">Durasi idle = waktu selesai − waktu mulai = ' + g.selesai + ' − ' + g.mulai + ' = <b>' + dur + '</b></span>' + '<span class="lf">Antrean: ' + antre + '</span>';
    } else {
      var b = baris[g.idx];
      var sebelum = sisaPada(i)[g.idx];
      var sesudah = sebelum - dur;
      isi = '<div class="lh">' + esc(g.nama) + ' dijalankan</div>' + '<span class="lf">Durasi = min(Q, sisa) = min(' + QUANTUM + ', ' + sebelum + ') = <b>' + dur + '</b></span>' + '<span class="lf">Waktu selesai = mulai + durasi = ' + g.mulai + ' + ' + dur + ' = <b>' + g.selesai + '</b></span>' + '<span class="lf">Sisa burst = ' + sebelum + ' − ' + dur + ' = <b>' + sesudah + '</b>' + (sesudah > 0 ? ' → kembali ke antrean' : ' → selesai') + '</span>';

      if (sesudah <= 0) {
        isi += '<span class="lf ok">CT = ' + g.selesai + '</span>' + '<span class="lf ok">TAT = CT − AT = ' + g.selesai + ' − ' + b.at + ' = <b>' + b.tat + '</b></span>' + '<span class="lf ok">WT = TAT − BT = ' + b.tat + ' − ' + b.bt + ' = <b>' + b.wt + '</b></span>';
      }

      isi += '<span class="lf">Antrean: ' + antre + '</span>';
    }

    return '<li' + (isNew ? ' class="new"' : '') + '><span class="dot" style="--c:' + warna(g) + '"></span>' + '<span class="lt mono">' + rentang + '</span><div class="lb">' + isi + '</div></li>';
  }

  function ringkasanHtml() {
    var tat = baris.map(function (b) {
      return b.tat;
    });
    var wt = baris.map(function (b) {
      return b.wt;
    });
    return '<li class="sum new"><span class="dot" style="--c:#10b981"></span>' + '<span class="lt mono">selesai</span><div class="lb">' + '<div class="lh">Ringkasan hasil</div>' + '<span class="lf">Rata-rata TAT = (' + tat.join(' + ') + ') / ' + baris.length + ' = <b>' + DATA.rata_tat + '</b></span>' + '<span class="lf">Rata-rata WT = (' + wt.join(' + ') + ') / ' + baris.length + ' = <b>' + DATA.rata_wt + '</b></span>' + '</div></li>';
  }

  function syncLog(k) {
    if (k === logCount) return;

    if (k === logCount + 1) {
      var h1 = logHtml(k - 1, true);
      if (k >= steps.length) h1 += ringkasanHtml();
      el.log.insertAdjacentHTML('beforeend', h1);
    } else {
      var h = '';

      for (var i = 0; i < k; i++) {
        h += logHtml(i, false);
      }

      if (k >= steps.length) h += ringkasanHtml();
      el.log.innerHTML = h;
    }

    logCount = k;
    el.log.scrollTop = el.log.scrollHeight;
  } // ----- Angka naik & konfeti -----


  function countUp(node) {
    var target = parseFloat(node.dataset.target);
    var dec = parseInt(node.dataset.dec || '0', 10);

    if (reduced) {
      node.textContent = String(target);
      return;
    }

    var t0 = performance.now(),
        d = 900;

    function f(now) {
      var p = Math.min(1, (now - t0) / d);
      var e = 1 - Math.pow(1 - p, 3);
      node.textContent = p < 1 ? (target * e).toFixed(dec) : String(target);
      if (p < 1) requestAnimationFrame(f);
    }

    requestAnimationFrame(f);
  }

  function confetti() {
    if (reduced) return;
    var cv = document.getElementById('confetti');
    var cx = cv.getContext('2d');
    cv.width = window.innerWidth;
    cv.height = window.innerHeight;
    var parts = [];

    for (var i = 0; i < 140; i++) {
      parts.push({
        x: cv.width / 2 + (Math.random() - 0.5) * 240,
        y: cv.height * 0.38,
        vx: (Math.random() - 0.5) * 13,
        vy: -Math.random() * 12 - 4,
        g: 0.28 + Math.random() * 0.15,
        s: 5 + Math.random() * 6,
        r: Math.random() * 6.28,
        vr: (Math.random() - 0.5) * 0.4,
        c: PALET[Math.floor(Math.random() * PALET.length)]
      });
    }

    var t0 = performance.now(),
        total = 2600;

    function loop(now) {
      var life = now - t0;
      cx.clearRect(0, 0, cv.width, cv.height);
      parts.forEach(function (p) {
        p.vy += p.g;
        p.x += p.vx;
        p.y += p.vy;
        p.vx *= 0.99;
        p.r += p.vr;
        cx.save();
        cx.translate(p.x, p.y);
        cx.rotate(p.r);
        cx.globalAlpha = Math.max(0, 1 - life / total);
        cx.fillStyle = p.c;
        cx.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * 0.6);
        cx.restore();
      });

      if (life < total) {
        requestAnimationFrame(loop);
      } else {
        cx.clearRect(0, 0, cv.width, cv.height);
      }
    }

    requestAnimationFrame(loop);
  } // ----- Render kondisi setelah k langkah (tanpa animasi) -----


  function render(k) {
    var t = k > 0 ? steps[k - 1].selesai : 0;
    blocks.forEach(function (b, i) {
      b.classList.add('instant');
      b.classList.toggle('show', i < k);
    });
    setTime(t);
    var s = sisaPada(k);
    baris.forEach(function (b, i) {
      setBar(i, s[i], s[i] <= 0 ? 'done' : b.at > t ? 'wait' : 'ready');
    });
    drawQueue(k > 0 ? steps[k - 1].queue : initialQueue);
    cpuRest(k);
    syncLog(k);
    el.step.textContent = k + ' / ' + steps.length;
    el.prog.style.width = k / steps.length * 100 + '%';
    var selesai = k >= steps.length;
    el.hasil.hidden = !selesai;

    if (selesai && !revealed) {
      revealed = true;
      Array.prototype.forEach.call(document.querySelectorAll('[data-target]'), countUp);
    }

    if (!selesai) revealed = false;
  } // ----- Animasi satu langkah eksekusi -----


  function animateStep(i, done) {
    var g = steps[i],
        ms = durMs(i),
        b = blocks[i];
    var before = sisaPada(i);
    cpuRun(g);
    var q = (i > 0 ? steps[i - 1].queue : initialQueue).slice();
    if (g.idx !== null) q.shift();
    drawQueue(q);
    if (g.idx !== null) setBar(g.idx, before[g.idx], 'run');
    b.classList.remove('instant');
    void b.offsetWidth;
    b.style.setProperty('--dur', ms + 'ms');
    b.classList.add('show');
    var t0 = performance.now();

    function frame(now) {
      var p = Math.min(1, (now - t0) / ms);
      var t = g.mulai + (g.selesai - g.mulai) * p;
      setTime(t);
      el.core.style.setProperty('--p', (p * 100).toFixed(1));
      if (g.idx !== null) setBar(g.idx, before[g.idx] - (g.selesai - g.mulai) * p, 'run');

      if (p < 1) {
        raf = requestAnimationFrame(frame);
      } else {
        done();
      }
    }

    raf = requestAnimationFrame(frame);
  }

  function updateBtn() {
    el.play.innerHTML = playing ? ICON_PAUSE + ' Jeda' : ICON_PLAY + (n >= steps.length ? ' Ulangi' : n > 0 ? ' Lanjut' : ' Putar');
  }

  function play() {
    if (playing) return;

    if (n >= steps.length) {
      n = 0;
      render(0);
    }

    playing = true;
    updateBtn();

    function run() {
      if (!playing) return;

      if (n >= steps.length) {
        playing = false;
        updateBtn();
        render(n);
        confetti();
        el.hasil.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest'
        });
        return;
      }

      animateStep(n, function () {
        if (!playing) return;
        n++;
        render(n);
        timer = setTimeout(run, 200);
      });
    }

    run();
  }

  function pause() {
    playing = false;
    clearTimeout(timer);
    cancelAnimationFrame(raf);
    render(n);
    updateBtn();
  }

  document.getElementById('btn-play').onclick = function () {
    playing ? pause() : play();
  };

  document.getElementById('btn-reset').onclick = function () {
    pause();
    n = 0;
    render(0);
    updateBtn();
  };

  document.getElementById('btn-prev').onclick = function () {
    pause();

    if (n > 0) {
      n--;
      render(n);
    }

    updateBtn();
  };

  document.getElementById('btn-next').onclick = function () {
    pause();

    if (n < steps.length) {
      n++;
      render(n);
    }

    updateBtn();
  };

  document.getElementById('btn-end').onclick = function () {
    pause();
    n = steps.length;
    render(n);
    updateBtn();
  };

  render(0);
  updateBtn();

  if (reduced) {
    n = steps.length;
    render(n);
    updateBtn();
  } else {
    startTimer = setTimeout(play, 600);
  }

  return function () {
    playing = false;
    clearTimeout(timer);
    clearTimeout(startTimer);
    cancelAnimationFrame(raf);
  };
}
/* ---------- Mulai ---------- */


muatDB();
window.addEventListener('hashchange', tampil);

if (!location.hash) {
  location.replace('#/materi');
} else {
  tampil();
}
//# sourceMappingURL=script.dev.js.map
