const map = L.map('map').setView([-7.264861, 112.743482], 13);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
  attribution: '© OpenStreetMap contributors'
}).addTo(map);

let markerRefs = [];
let allMarkers = [];

const provinsiSelect = document.getElementById("provinsiSelect");
const kotaSelect = document.getElementById("kotaSelect");
const kecamatanSelect = document.getElementById("kecamatanSelect");
const kelurahanSelect = document.getElementById("kelurahanSelect");

// Ambil semua marker dari database
fetch("get-markers.php")
  .then(response => response.json())
  .then(data => {
    allMarkers = data;
    renderMarkers(data);
  });

// Ambil daftar provinsi dari database
fetch("get-provinsi.php")
  .then(res => res.json())
  .then(data => {
    data.forEach(prov => {
      const option = document.createElement("option");
      option.value = prov;
      option.textContent = prov;
      provinsiSelect.appendChild(option);
    });
  });


  function renderMarkers(data) {
    markerRefs.forEach(ref => map.removeLayer(ref));
    markerRefs = [];
  
    // Hapus heatLayer jika sedang aktif
    if (heatLayer) {
      map.removeLayer(heatLayer);
      createHeatmap(data);  // Bikin ulang dengan data terfilter
    }
  
    const now = new Date();
  
    data.forEach(m => {
      const kategori = m.kategory_utama?.toLowerCase();
      const jam = m.jam_operasional;
      const { buka, tutup, aktifHariIni } = parseJamOperasional(jam);
      const sedangBuka = aktifHariIni && now >= buka && now <= tutup;
  
      const iconMap = {
        "masjid": "fa-mosque",
        "peribadahan-kristen": "fa-church",
        "rumah sakit": "fa-hospital",
        "komersial": "fa-store",
        "komunikasi": "fa-tower-broadcast",
        "pemerintahan": "fa-landmark",
        "hunian": "fa-house",
        "sekolah": "fa-school",
        "industri": "fa-industry",
        "wisata": "fa-camera"
      };
      
      const warnaBg = {
        "masjid": "black",
        "peribadahan-kristen": "red",
        "rumah sakit": "green",
        "komersial": "blue",
        "komunikasi": "yellow",
        "pemerintahan": "gray",
        "hunian": "pink",
        "sekolah": "purple",
        "industri": "cyan",
        "wisata": "brown"
      };
      
      const iconClass = iconMap[kategori] || "fa-location-dot";
      const bg = warnaBg[kategori] || "white";
      const warna = sedangBuka ? "green" : "red";
      
      const icon = L.divIcon({
        className: "custom-icon",
        html: `
          <div style="
            width: 40px;
            height: 40px;
            background: ${bg};
            border-radius: 50% 50% 50% 0;
            transform: rotate(-45deg);
            position: relative;
            box-shadow: 0 0 5px rgba(0,0,0,0.3);
          ">
            <div style="
              transform: rotate(45deg);
              font-size: 20px;
              color: white;
              display: flex;
              align-items: center;
              justify-content: center;
              width: 100%;
              height: 100%;
            ">
              <i class="fa-solid ${iconClass}"></i>
            </div>
          </div>
        `,
        iconSize: [40, 40],
        iconAnchor: [20, 40],
        popupAnchor: [0, -40]
      });
      
  
      const marker = L.marker([m.latitude, m.longitude], { icon }).bindPopup(`
        <h3>${m.nama_marker}</h3>
        <p><strong>Kategori: </strong>${m.category}</p>
        <p><strong>Jam operasional:</strong> ${m.jam_operasional}</p>
        <p><strong>Status saat ini:</strong> ${sedangBuka ? '<span style="color:green;">Buka</span>' : '<span style="color:red;">Tutup</span>'}</p>
        <p><strong>Keterangan: </strong>${m.keterangan_tempat}</p>
      `);
  
      marker.addTo(map);
      markerRefs.push(marker);

      const item = document.createElement("div");
      item.className = "marker-item";
      item.innerHTML = `<span style="margin-right:8px;">📍</span><strong>${m.nama_marker}</strong>`;
      item.onclick = () => {
        map.setView([m.latitude, m.longitude], 17);
        marker.openPopup();
      };
    });
  }


function parseJamOperasional(jamStr) {
  const now = new Date();
  const hariIni = now.getDay(); // 0: Minggu, 1: Senin, ..., 6: Sabtu
  const hariList = ['minggu', 'senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu'];

  // Regex: menangani dua format:
  // 1. senin - jumat, 08:00 - 18:00
  // 2. minggu, 08:00 - 10:00
  const regexRentang = /(senin|selasa|rabu|kamis|jumat|sabtu|minggu)\s*-\s*(senin|selasa|rabu|kamis|jumat|sabtu|minggu),?\s*(\d{2}:\d{2})\s*-\s*(\d{2}:\d{2})/i;
  const regexSatuHari = /(senin|selasa|rabu|kamis|jumat|sabtu|minggu),?\s*(\d{2}:\d{2})\s*-\s*(\d{2}:\d{2})/i;

  let match = jamStr.match(regexRentang);
  if (match) {
    const [_, hariMulai, hariSelesai, jamMulai, jamTutup] = match;
    const indexMulai = hariList.indexOf(hariMulai.toLowerCase());
    const indexSelesai = hariList.indexOf(hariSelesai.toLowerCase());

    const dalamRentangHari = indexMulai <= indexSelesai
      ? (hariIni >= indexMulai && hariIni <= indexSelesai)
      : (hariIni >= indexMulai || hariIni <= indexSelesai);

    const [h1, m1] = jamMulai.split(':').map(Number);
    const [h2, m2] = jamTutup.split(':').map(Number);

    return {
      buka: new Date(now.getFullYear(), now.getMonth(), now.getDate(), h1, m1),
      tutup: new Date(now.getFullYear(), now.getMonth(), now.getDate(), h2, m2),
      aktifHariIni: dalamRentangHari
    };
  }

  match = jamStr.match(regexSatuHari);
  if (match) {
    const [_, hari, jamMulai, jamTutup] = match;
    const indexHari = hariList.indexOf(hari.toLowerCase());
    const aktifHariIni = (hariIni === indexHari);

    const [h1, m1] = jamMulai.split(':').map(Number);
    const [h2, m2] = jamTutup.split(':').map(Number);

    return {
      buka: new Date(now.getFullYear(), now.getMonth(), now.getDate(), h1, m1),
      tutup: new Date(now.getFullYear(), now.getMonth(), now.getDate(), h2, m2),
      aktifHariIni: aktifHariIni
    };
  }

  // fallback: buka 24 jam (jika format tidak dikenali)
  return {
    buka: new Date(now.setHours(0, 0, 0, 0)),
    tutup: new Date(now.setHours(23, 59, 59, 999)),
    aktifHariIni: true
  };
}

function cekStatusSekarang(jamStr) {
  const info = parseJamOperasional(jamStr);
  const now = new Date();

  const sedangBuka = (
    info.aktifHariIni &&
    now >= info.buka &&
    now <= info.tutup
  );

  return sedangBuka ? "Buka" : "Tutup";
}

  
  const jamOperasional = "senin - minggu, 08:00 - 18:00";
  
  setInterval(() => {
    const status = cekStatusSekarang(jamOperasional);
    console.log("Status saat ini:", status);
  
    const statusEl = document.getElementById("status-operasional");
    if (statusEl) statusEl.textContent = status;
  }, 1000);


// Filter berdasarkan provinsi
provinsiSelect.addEventListener("change", function () {
  const selectedProv = this.value.toUpperCase();
  kotaSelect.innerHTML = `<option value="">-- Pilih Kota/Kabupaten --</option>`;
  kecamatanSelect.innerHTML = `<option value="">-- Pilih Kecamatan --</option>`;
  kelurahanSelect.innerHTML = `<option value="">-- Pilih Kelurahan --</option>`;
  kotaSelect.disabled = kecamatanSelect.disabled = kelurahanSelect.disabled = true;

  const filtered = allMarkers.filter(m => m.provinsi.toUpperCase() === selectedProv);
  renderMarkers(filtered);

  const kotaList = [...new Set(filtered.map(m => m.kabupaten))];
  kotaList.forEach(kota => {
    const option = document.createElement("option");
    option.value = kota;
    option.textContent = kota;
    kotaSelect.appendChild(option);
  });
  kotaSelect.disabled = false;
});

// Filter berdasarkan kota/kabupaten
kotaSelect.addEventListener("change", function () {
  const selectedKota = this.value.toUpperCase();
  kecamatanSelect.innerHTML = `<option value="">-- Pilih Kecamatan --</option>`;
  kelurahanSelect.innerHTML = `<option value="">-- Pilih Kelurahan --</option>`;
  kecamatanSelect.disabled = kelurahanSelect.disabled = true;

  const filtered = allMarkers.filter(m => m.kabupaten.toUpperCase() === selectedKota);
  renderMarkers(filtered);

  const kecList = [...new Set(filtered.map(m => m.kecamatan))];
  kecList.forEach(kec => {
    const option = document.createElement("option");
    option.value = kec;
    option.textContent = kec;
    kecamatanSelect.appendChild(option);
  });
  kecamatanSelect.disabled = false;
});

// Filter berdasarkan kecamatan
kecamatanSelect.addEventListener("change", function () {
  const selectedKec = this.value.toUpperCase();
  kelurahanSelect.innerHTML = `<option value="">-- Pilih Kelurahan --</option>`;
  kelurahanSelect.disabled = true;

  const filtered = allMarkers.filter(m => m.kecamatan.toUpperCase() === selectedKec);
  renderMarkers(filtered);

  const kelList = [...new Set(filtered.map(m => m.kelurahan))];
  kelList.forEach(kel => {
    const option = document.createElement("option");
    option.value = kel;
    option.textContent = kel;
    kelurahanSelect.appendChild(option);
  });
  kelurahanSelect.disabled = false;
});

// Filter berdasarkan kelurahan
kelurahanSelect.addEventListener("change", function () {
  const selectedKel = this.value.toUpperCase();
  const filtered = allMarkers.filter(m => m.kelurahan.toUpperCase() === selectedKel);
  renderMarkers(filtered);
});

let heatLayer;

function toggleHeatmap() {
  if (heatLayer) {
    map.removeLayer(heatLayer);
    heatLayer = null;
  } else {
    const positions = markerRefs.map(m => {
      const latlng = m.getLatLng();
      return [latlng.lat, latlng.lng];
    });

    createHeatmap(allMarkers);
  }
}


function createHeatmap(data) {
  const heatPoints = data
    .map(m => [m.latitude, m.longitude])
    .filter(([lat, lng]) => lat !== undefined && lng !== undefined);

  heatLayer = L.heatLayer(heatPoints, {
    radius: 30,
    blur: 20,
    maxZoom: 17,
  }).addTo(map);
}

function toggleMenu() {
  const menu = document.getElementById('hamburgerMenu');
  menu.style.display = (menu.style.display === 'block') ? 'none' : 'block';
}