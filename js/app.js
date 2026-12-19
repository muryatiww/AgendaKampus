// ===== Variabel =====
const KUNCI = "pesertaAgenda";
let daftarAcara = [];                 // array data acara dari JSON
let peserta = [];                     // array data peserta
try { peserta = JSON.parse(localStorage.getItem(KUNCI)) || []; } catch (e) { peserta = []; }

const form = document.getElementById("form");
const pesan = document.getElementById("pesan");

// ===== AJAX jQuery: ambil data JSON =====
function muatAcara() {
  $("#statusData").text("Memuat data acara...").attr("class", "");
  $.ajax({ url: "data/events.json", dataType: "json", cache: false })
    .done(function (data) {
      daftarAcara = data;
      isiPilihan();
      tampilkanAcara();
      $("#statusData").text("Data berhasil dimuat: " + data.length + " acara.").attr("class", "sukses");
    })
    .fail(function () {
      $("#statusData").text("Gagal memuat data. Jalankan lewat Live Server atau GitHub Pages.").attr("class", "error");
    });
}

function isiPilihan() {
  $("#acara option:not(:first), #filter option:not(:first)").remove();
  const kategori = [];
  for (const a of daftarAcara) {
    $("#acara").append($("<option>").val(a.nama).text(a.nama));
    if (!kategori.includes(a.kategori)) {
      kategori.push(a.kategori);
      $("#filter").append($("<option>").val(a.kategori).text(a.kategori));
    }
  }
}

function tampilkanAcara() {
  const kata = $("#cari").val().toLowerCase();
  const kategori = $("#filter").val();
  $("#daftarAcara").html("");
  let tampil = 0;

  for (const a of daftarAcara) {
    // continue: lewati acara yang tidak cocok
    if (kategori !== "Semua" && a.kategori !== kategori) continue;
    if (!a.nama.toLowerCase().includes(kata)) continue;

    const tgl = new Date(a.tanggal + "T00:00:00");
    const kotakTanggal = $("<div class='tanggal'>")
      .append($("<b>").text(tgl.getDate()))
      .append($("<span>").text(tgl.toLocaleDateString("id-ID", { month: "short", year: "numeric" })));
    const detail = $("<div class='detail'>").hide()
      .append($("<p>").text(a.deskripsi))
      .append($("<p>").text("Penyelenggara: " + a.penyelenggara));
    const isi = $("<div class='isi'>")
      .append($("<h3>").text(a.nama))
      .append($("<p>").text(a.kategori + ", pukul " + a.waktu + " di " + a.lokasi))
      .append(detail)
      .append("<button class='lihat'>Lihat detail</button>");

    $("#daftarAcara").append($("<article>").append(kotakTanggal, isi));
    tampil++;
  }
  if (tampil === 0) $("#daftarAcara").append($("<p>").text("Acara tidak ditemukan. Coba kata kunci lain."));
}

// ===== Event jQuery =====
$("#muatUlang").click(muatAcara);
$("#cari").keyup(tampilkanAcara);
$("#tombolMenu").click(function () { $("#menu").toggleClass("buka"); });
$("#menu a").click(function () { $("#menu").removeClass("buka"); });
$("#form input").focus(function () { $(this).removeClass("salah"); });

// .on() untuk elemen yang dibuat secara dinamis
$("#daftarAcara")
  .on("click", ".lihat", function () {
    const tombol = $(this);
    tombol.siblings(".detail").slideToggle(200);
    tombol.text(tombol.text() === "Lihat detail" ? "Tutup detail" : "Lihat detail");
  })
  .on("mouseenter", "article", function () { $(this).addClass("sorot"); })
  .on("mouseleave", "article", function () { $(this).removeClass("sorot"); });

// ===== DOM & addEventListener =====
document.getElementById("filter").addEventListener("change", tampilkanAcara);

document.getElementById("ket").addEventListener("input", function () {
  document.getElementById("hitung").textContent = this.value.length + "/100";
});

function tampilPesan(teks, jenis) {
  pesan.textContent = teks;
  pesan.className = jenis;
}

function validasi(d) {
  if (d.nama.length < 3) return ["nama", "Nama minimal 3 karakter."];
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) return ["email", "Format email salah. Contoh: nama@email.com"];
  if (!/^08\d{8,11}$/.test(d.telepon)) return ["telepon", "Nomor telepon harus diawali 08, angka saja, 10-13 digit."];
  if (d.acara === "") return ["acara", "Pilih salah satu acara."];
  for (const p of peserta) {
    if (p.email === d.email && p.acara === d.acara) return ["email", "Email ini sudah terdaftar di acara tersebut."];
  }
  return null;
}

form.addEventListener("submit", function (e) {
  e.preventDefault();
  const data = { id: Date.now() };
  for (const id of ["nama", "email", "telepon", "acara", "ket"]) {
    data[id] = document.getElementById(id).value.trim();
  }
  form.querySelectorAll(".salah").forEach(el => el.classList.remove("salah"));

  const salah = validasi(data);
  if (salah) {
    document.getElementById(salah[0]).classList.add("salah");
    tampilPesan(salah[1], "error");
    return;
  }
  peserta.push(data);
  simpan();
  tampilkanPeserta();
  form.reset();
  document.getElementById("hitung").textContent = "0/100";
  tampilPesan("Pendaftaran " + data.nama + " berhasil.", "sukses");
});

function simpan() {
  try { localStorage.setItem(KUNCI, JSON.stringify(peserta)); } catch (e) { console.warn(e); }
}

function tampilkanPeserta() {
  const tabel = document.getElementById("tabel");
  tabel.innerHTML = "";
  for (const p of peserta) {
    const baris = document.createElement("tr");
    for (const nilai of [p.nama, p.email, p.telepon, p.acara, p.ket || "-"]) {
      const sel = document.createElement("td");
      sel.textContent = nilai;
      baris.appendChild(sel);
    }
    $(baris).append($("<td>").append($("<button class='hapus'>").text("Hapus").attr("data-id", p.id)));
    tabel.appendChild(baris);
  }
  if (peserta.length === 0) $("#tabel").html("<tr><td colspan='6'>Belum ada peserta. Isi formulir di atas.</td></tr>");
  document.getElementById("jumlah").textContent = peserta.length;
}

$("#tabel").on("click", ".hapus", function () {
  if (!confirm("Hapus data peserta ini?")) return;
  const id = Number($(this).attr("data-id"));
  $(this).closest("tr").fadeOut(300, function () {
    $(this).remove();
    peserta = peserta.filter(p => p.id !== id);
    simpan();
    tampilkanPeserta();
    tampilPesan("Data peserta dihapus.", "sukses");
  });
});

tampilkanPeserta();
muatAcara();
