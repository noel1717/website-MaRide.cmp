document.addEventListener('DOMContentLoaded', function() {
    const detailModal = new bootstrap.Modal(document.getElementById('detailModal'));
    const btnsDetail = document.querySelectorAll('.btnDetail');
    const whatsappNumber = "6289515750507";
    const ubLocation = { lat: -7.9547, lon: 112.6145 };

    let pickupLocation = null;
    let distanceKm = 0;
    
    const baseFare = 5000;
    const ratePerKm = 5000;

    function generateStockData(endDate) {
        const stock = {};
        const currentDate = new Date();
        currentDate.setHours(0, 0, 0, 0); 
        
        while (currentDate <= endDate) {
            const dateString = currentDate.toISOString().slice(0, 10);
            stock[dateString] = {
                '05:00': 10,
                '05:15': 10,
                '05:30': 10
            };
            currentDate.setDate(currentDate.getDate() + 1);
        }
        return stock;
    }

    const endDate2026 = new Date('2026-12-31');
    const stockData = generateStockData(endDate2026);

    function formatRupiah(number) {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0
        }).format(number);
    }

    function calculateDistance(lat1, lon1, lat2, lon2) {
        const R = 6371;
        const dLat = (lat2 - lat1) * Math.PI / 180;
        const dLon = (lon2 - lon1) * Math.PI / 180;
        const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    }

    function updateStockStatus() {
        const tanggal = document.getElementById('tanggalBooking').value;
        const waktuBerangkatTerpilih = document.querySelector('input[name="waktuBerangkat"]:checked');
        const stokStatusEl = document.getElementById('stokStatus');
        const pesanSekarangBtn = document.getElementById('pesanSekarangBtn');

        if (!tanggal || !waktuBerangkatTerpilih) {
            stokStatusEl.textContent = 'Pilih tanggal dan jam';
            pesanSekarangBtn.disabled = true;
            return;
        }

        const jam = waktuBerangkatTerpilih.value;
        const stokHariIni = stockData[tanggal] || {};
        const stokSaatIni = stokHariIni[jam] !== undefined ? stokHariIni[jam] : 0;

        if (stokSaatIni <= 0) {
            stokStatusEl.textContent = 'Habis';
            stokStatusEl.classList.remove('text-warning');
            stokStatusEl.classList.add('text-danger');
            pesanSekarangBtn.disabled = true;
        } else {
            stokStatusEl.textContent = `Tersisa ${stokSaatIni} slot`;
            stokStatusEl.classList.remove('text-danger');
            stokStatusEl.classList.add('text-warning');
            pesanSekarangBtn.disabled = false;
        }
    }

    function updateTotalPayment() {
        const totalPembayaranEl = document.getElementById('modal-total-pembayaran');
        if (pickupLocation) {
            let total = baseFare;
            if (distanceKm > 0) {
                const fareKm = (distanceKm > 2) ? (distanceKm - 2) * ratePerKm : 0;
                total += Math.round(fareKm);
            }
            totalPembayaranEl.textContent = formatRupiah(total);
        } else {
            totalPembayaranEl.textContent = "Menunggu lokasi...";
        }
    }

    btnsDetail.forEach(btn => {
        btn.addEventListener('click', function() {
            const card = this.closest('.card');
            const judul = card.querySelector('.card-title').textContent;
            const deskripsi = card.querySelector('.deskripsi-tersembunyi').textContent;
            const gambar = card.querySelector('.card-img-top').src;

            document.getElementById('modal-judul-produk').textContent = judul;
            document.getElementById('modal-deskripsi-produk').textContent = deskripsi;
            document.getElementById('modal-tarif-dasar').textContent = formatRupiah(baseFare);
            document.getElementById('modal-tarif-per-km').textContent = formatRupiah(ratePerKm);
            document.getElementById('modal-gambar-produk').src = gambar;
            document.getElementById('alamatTujuan').value = `Universitas Brawijaya (${judul})`;

            document.getElementById('bookingForm').reset();
            pickupLocation = null;
            distanceKm = 0;
            updateStockStatus();
            updateTotalPayment();
            
            document.getElementById('alamatManualContainer').classList.remove('d-none');
            document.getElementById('alamatTitikContainer').classList.add('d-none');
            document.getElementById('metodeManual').checked = true;
            document.getElementById('alamatPenjemputanManual').required = true;
            document.getElementById('alamatPenjemputanTitik').required = false;

            detailModal.show();
        });
    });

    document.querySelectorAll('input[name="pilihMetodeAlamat"]').forEach(radio => {
        radio.addEventListener('change', function() {
            const isManual = this.value === 'manual';
            document.getElementById('alamatManualContainer').classList.toggle('d-none', !isManual);
            document.getElementById('alamatTitikContainer').classList.toggle('d-none', isManual);

            document.getElementById('alamatPenjemputanManual').required = isManual;
            document.getElementById('alamatPenjemputanTitik').required = !isManual;

            pickupLocation = null;
            distanceKm = 0;
            updateTotalPayment();
        });
    });

    document.getElementById('shareLocBtn').addEventListener('click', function() {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(position => {
                pickupLocation = {
                    lat: position.coords.latitude,
                    lon: position.coords.longitude
                };
                const alamatPenjemputanTitik = document.getElementById('alamatPenjemputanTitik');
                alamatPenjemputanTitik.value = `Lokasi berhasil dibagikan. Koordinat: Lat ${pickupLocation.lat}, Long ${pickupLocation.lon}`;
                
                distanceKm = calculateDistance(pickupLocation.lat, pickupLocation.lon, ubLocation.lat, ubLocation.lon);
                
                updateTotalPayment();
            }, error => {
                alert("Gagal mendapatkan lokasi. Mohon izinkan akses lokasi.");
                pickupLocation = null;
                updateTotalPayment();
            });
        } else {
            alert("Geolocation tidak didukung oleh browser ini.");
            pickupLocation = null;
            updateTotalPayment();
        }
    });

    document.getElementById('tanggalBooking').addEventListener('change', updateStockStatus);
    document.getElementById('pilihanJamBerangkatContainer').addEventListener('change', updateStockStatus);
    document.getElementById('pilihanJamPulangContainer').addEventListener('change', updateStockStatus);

    document.getElementById('pesanSekarangBtn').addEventListener('click', function() {
        const form = document.getElementById('bookingForm');
        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        const nama = document.getElementById('namaPembeli').value;
        const tanggal = document.getElementById('tanggalBooking').value;
        const waktuBerangkat = document.querySelector('input[name="waktuBerangkat"]:checked').value;
        const waktuPulang = document.querySelector('input[name="waktuPulang"]:checked').value;
        const judul = document.getElementById('modal-judul-produk').textContent;
        const totalText = document.getElementById('modal-total-pembayaran').textContent;
        
        let alamat = "";
        if (document.getElementById('metodeManual').checked) {
            alamat = document.getElementById('alamatPenjemputanManual').value;
        } else {
            alamat = document.getElementById('alamatPenjemputanTitik').value;
        }

        const pesan = `Halo, saya ingin booking layanan MaRide.\n\nDetail Pesanan:\n- Nama: ${nama}\n- Layanan: ${judul}\n- Tanggal: ${tanggal}\n- Jam Berangkat: ${waktuBerangkat}\n- Jam Pulang: ${waktuPulang}\n- Alamat: ${alamat}\n- Total Pembayaran: ${totalText} (berdasarkan jarak ${distanceKm.toFixed(2)} km)\n\nMohon konfirmasi pesanan saya. Terima kasih.`;

        const encodedPesan = encodeURIComponent(pesan);
        const url = `https://wa.me/${whatsappNumber}?text=${encodedPesan}`;

        window.open(url, '_blank');
        detailModal.hide();
    });
});