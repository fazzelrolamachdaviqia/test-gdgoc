/* ===== Konfigurasi dasar ===== */
// Kunci untuk menyimpan data di localStorage
const KUNCI_STORAGE = "mymoney_transaksi";

// Ambil elemen-elemen HTML yang akan dipakai
const form = document.getElementById("form-transaksi");
const inputKeterangan = document.getElementById("keterangan");
const inputNominal = document.getElementById("nominal");
const inputJenis = document.getElementById("jenis");
const inputTanggal = document.getElementById("tanggal");
const pesanError = document.getElementById("pesan-error");
const daftarTransaksi = document.getElementById("daftar-transaksi");
const elPemasukan = document.getElementById("total-pemasukan");
const elPengeluaran = document.getElementById("total-pengeluaran");
const elSaldo = document.getElementById("sisa-saldo");

// Daftar semua transaksi (diisi dari localStorage saat halaman dibuka)
let transaksi = muatData();

/* ===== Fungsi bantu ===== */

// Ubah angka jadi format rupiah, contoh: 15000 -> "Rp 15.000"
function formatRupiah(angka) {
  const hasil = "Rp " + Math.abs(angka).toLocaleString("id-ID");
  return angka < 0 ? "-" + hasil : hasil;
}

// Ubah tanggal "2026-12-12" jadi "12 Des 2026"
function formatTanggal(teks) {
  const [tahun, bulan, hari] = teks.split("-").map(Number);
  const tgl = new Date(tahun, bulan - 1, hari);
  return tgl.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

// Ambil tanggal hari ini (zona waktu lokal) dalam format YYYY-MM-DD
function tanggalHariIni() {
  const sekarang = new Date();
  const tahun = sekarang.getFullYear();
  const bulan = String(sekarang.getMonth() + 1).padStart(2, "0");
  const hari = String(sekarang.getDate()).padStart(2, "0");
  return `${tahun}-${bulan}-${hari}`;
}

/* ===== Penyimpanan (localStorage) ===== */

// Baca data tersimpan; kalau kosong atau rusak, kembalikan array kosong
function muatData() {
  try {
    const data = JSON.parse(localStorage.getItem(KUNCI_STORAGE));
    return Array.isArray(data) ? data : [];
  } catch (error) {
    return [];
  }
}

// Simpan data terbaru ke localStorage
function simpanData() {
  try {
    localStorage.setItem(KUNCI_STORAGE, JSON.stringify(transaksi));
  } catch (error) {
    tampilkanError("Data tidak bisa disimpan di browser ini.");
  }
}

/* ===== Tampilan ===== */

// Munculkan atau sembunyikan pesan error di bawah formulir
function tampilkanError(pesan) {
  pesanError.textContent = pesan;
  pesanError.hidden = !pesan;
}

// Hitung dan tampilkan total pemasukan, pengeluaran, dan saldo
function perbaruiRingkasan() {
  let totalMasuk = 0;
  let totalKeluar = 0;

  transaksi.forEach((item) => {
    if (item.jenis === "pemasukan") {
      totalMasuk += item.nominal;
    } else {
      totalKeluar += item.nominal;
    }
  });

  elPemasukan.textContent = formatRupiah(totalMasuk);
  elPengeluaran.textContent = formatRupiah(totalKeluar);
  elSaldo.textContent = formatRupiah(totalMasuk - totalKeluar);
}

// Buat satu sel tabel berisi teks (pakai textContent supaya aman dari kode sisipan)
function buatSel(teks, kelas) {
  const td = document.createElement("td");
  td.textContent = teks;
  if (kelas) td.className = kelas;
  return td;
}

// Gambar ulang seluruh baris tabel riwayat
function tampilkanRiwayat() {
  daftarTransaksi.innerHTML = "";

  // Kalau belum ada data, tampilkan satu baris pesan
  if (transaksi.length === 0) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 5;
    td.className = "kosong";
    td.textContent = "Belum ada transaksi. Tambahkan yang pertama lewat formulir.";
    tr.appendChild(td);
    daftarTransaksi.appendChild(tr);
    return;
  }

  // Urutkan dari tanggal terbaru; kalau sama, yang dibuat belakangan di atas
  const terurut = [...transaksi].sort((a, b) => {
    if (a.tanggal !== b.tanggal) return a.tanggal < b.tanggal ? 1 : -1;
    return b.id - a.id;
  });

  terurut.forEach((item) => {
    const tr = document.createElement("tr");
    const adalahMasuk = item.jenis === "pemasukan";

    tr.appendChild(buatSel(formatTanggal(item.tanggal)));
    tr.appendChild(buatSel(item.keterangan, "keterangan"));

    // Sel jenis berisi label kecil berwarna
    const tdJenis = document.createElement("td");
    const badge = document.createElement("span");
    badge.className = "badge " + (adalahMasuk ? "badge-pemasukan" : "badge-pengeluaran");
    badge.textContent = adalahMasuk ? "Pemasukan" : "Pengeluaran";
    tdJenis.appendChild(badge);
    tr.appendChild(tdJenis);

    // Sel nominal: hijau untuk pemasukan, merah untuk pengeluaran
    tr.appendChild(
      buatSel(
        (adalahMasuk ? "+ " : "- ") + formatRupiah(item.nominal),
        "kanan " + (adalahMasuk ? "nominal-pemasukan" : "nominal-pengeluaran")
      )
    );

    // Sel aksi berisi tombol Hapus
    const tdAksi = document.createElement("td");
    const tombol = document.createElement("button");
    tombol.type = "button";
    tombol.className = "btn btn-hapus";
    tombol.textContent = "Hapus";
    tombol.dataset.id = item.id;
    tombol.setAttribute("aria-label", "Hapus transaksi " + item.keterangan);
    tdAksi.appendChild(tombol);
    tr.appendChild(tdAksi);

    daftarTransaksi.appendChild(tr);
  });
}

// Perbarui seluruh tampilan sekaligus
function render() {
  perbaruiRingkasan();
  tampilkanRiwayat();
}

/* ===== Aksi pengguna ===== */

// Saat formulir dikirim: cek isian, simpan, lalu tampilkan ulang
form.addEventListener("submit", (event) => {
  event.preventDefault();

  const keterangan = inputKeterangan.value.trim();
  const nominal = Number(inputNominal.value);
  const jenis = inputJenis.value;
  const tanggal = inputTanggal.value;

  // Validasi sederhana sebelum data disimpan
  if (keterangan === "") {
    tampilkanError("Keterangan belum diisi.");
    inputKeterangan.focus();
    return;
  }
  if (!Number.isFinite(nominal) || nominal <= 0) {
    tampilkanError("Nominal harus berupa angka lebih dari 0.");
    inputNominal.focus();
    return;
  }
  if (tanggal === "") {
    tampilkanError("Tanggal belum dipilih.");
    inputTanggal.focus();
    return;
  }

  tampilkanError("");

  // Tambahkan transaksi baru; id memakai waktu saat ini agar unik
  transaksi.push({
    id: Date.now(),
    keterangan: keterangan,
    nominal: Math.round(nominal),
    jenis: jenis,
    tanggal: tanggal,
  });

  simpanData();
  render();

  // Kosongkan form, tanggal dan jenis dibiarkan supaya input berikutnya lebih cepat
  inputKeterangan.value = "";
  inputNominal.value = "";
  inputKeterangan.focus();
});

// Satu pendengar di tabel untuk semua tombol Hapus (event delegation)
daftarTransaksi.addEventListener("click", (event) => {
  const tombol = event.target.closest(".btn-hapus");
  if (!tombol) return;

  const id = Number(tombol.dataset.id);
  transaksi = transaksi.filter((item) => item.id !== id);

  simpanData();
  render();
});

/* ===== Jalankan saat halaman dibuka ===== */
inputTanggal.value = tanggalHariIni(); // tanggal default: hari ini
render();
