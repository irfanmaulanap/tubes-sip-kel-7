/**
 * WebGIS - Pemetaan Daya Serap Polusi terhadap RTH
 * Klasifikasi berdasarkan nilai _mean (efektivitas)
 * Data: polygonn.geojson
 */

// ========== INISIALISASI PETA ==========
var map = L.map('map').setView([-6.2, 106.8], 11);

// Basemap ESRI Dark Gray Canvas (Hitam)
L.tileLayer('https://services.arcgisonline.com/arcgis/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}', {
    attribution: 'Tiles &copy; <a href="https://www.esri.com">Esri</a>',
    maxZoom: 19
}).addTo(map);

// ========== VARIABEL ==========
var geoLayer = null;

// ========== FUNGSI KLASIFIKASI BERDASARKAN _mean ==========
function getClassFromMean(meanValue) {
    var val = Number(meanValue);
    
    // Klasifikasi 5 kelas berdasarkan nilai _mean
    if (val >= 0.40 && val <= 1.20) {
        return {
            name: 'Sangat Tidak Efektif',
            color: '#d73027',  // Merah
            range: '0,40 - 1,20',
            description: 'Daya serap sangat rendah, RTH perlu ditambah segera',
            action: '🚨 Penambahan RTH segera'
        };
    }
    else if (val >= 1.21 && val <= 1.90) {
        return {
            name: 'Tidak Efektif',
            color: '#fc8d59',  // Oranye
            range: '1,21 - 1,90',
            description: 'Daya serap rendah, perlu intervensi',
            action: '⚠️ Perlu perhatian khusus'
        };
    }
    else if (val >= 1.91 && val <= 2.50) {
        return {
            name: 'Cukup Efektif',
            color: '#fee090',  // Kuning
            range: '1,91 - 2,50',
            description: 'Daya serap sedang, perlu monitoring',
            action: '📊 Monitoring berkala'
        };
    }
    else if (val >= 2.51 && val <= 3.10) {
        return {
            name: 'Efektif',
            color: '#a6d96a',  // Hijau muda
            range: '2,51 - 3,10',
            description: 'Daya serap baik, pertahankan',
            action: '✅ Pemeliharaan rutin'
        };
    }
    else if (val >= 3.11 && val <= 3.90) {
        return {
            name: 'Sangat Efektif',
            color: '#1a9850',  // Hijau tua
            range: '3,11 - 3,90',
            description: 'Daya serap sangat baik, lestarikan',
            action: '🌿 Lestarikan'
        };
    }
    
    // Default untuk nilai di luar rentang
    return {
        name: 'Tidak Terklasifikasi',
        color: '#4a4a4a',
        range: '-',
        description: 'Nilai tidak dalam rentang',
        action: '🔍 Perlu verifikasi'
    };
}

// ========== STYLE FEATURE ==========
function styleFeature(feature) {
    var meanValue = feature.properties?._mean ?? 0;
    var kelas = getClassFromMean(meanValue);
    
    return {
        fillColor: kelas.color,
        weight: 0.8,
        opacity: 0.7,
        color: '#333333',
        fillOpacity: 0.75
    };
}

// ========== POPUP ==========
function onEachFeature(feature, layer) {
    if (!feature || !feature.properties) return;
    
    var meanValue = feature.properties._mean ?? 0;
    var kelas = getClassFromMean(meanValue);
    var id = feature.properties.id ?? feature.properties.fid ?? '-';
    var rowIndex = feature.properties.row_index ?? '-';
    var colIndex = feature.properties.col_index ?? '-';
    
    var popupContent = `
        <div class="popup-content">
            <h4>🌿 Efektivitas RTH</h4>
            <hr>
            <p><strong>🏷️ Klasifikasi:</strong><br>
            <span style="color: ${kelas.color}; font-weight: bold;">${kelas.name}</span></p>
            <p><strong>📊 Nilai Efektivitas:</strong> ${meanValue}</p>
            <p><strong>📈 Rentang:</strong> ${kelas.range}</p>
            <p><strong>🎯 Rekomendasi:</strong> ${kelas.action}</p>
            <hr>
            <p><strong>📝 Deskripsi:</strong><br>${kelas.description}</p>
            <hr>
            <p><strong>🆔 ID:</strong> ${id}</p>
            <p><strong>📍 Grid:</strong> Baris ${rowIndex}, Kolom ${colIndex}</p>
        </div>
    `;
    
    layer.bindPopup(popupContent, {
        className: 'custom-popup',
        maxWidth: 320,
        minWidth: 260
    });
    
    // Hover effect
    layer.on('mouseover', function() {
        layer.setStyle({
            weight: 2.5,
            color: '#ffffff',
            opacity: 1,
            fillOpacity: 0.85
        });
        if (layer.getElement()) {
            layer.getElement().style.cursor = 'pointer';
        }
    });
    
    layer.on('mouseout', function() {
        if (geoLayer) {
            geoLayer.resetStyle(layer);
        }
    });
}

// ========== LOADING ==========
function showLoading() {
    var overlay = document.getElementById('loading-overlay');
    if (overlay) {
        overlay.style.display = 'flex';
    }
}

function hideLoading() {
    var overlay = document.getElementById('loading-overlay');
    if (overlay) {
        overlay.style.display = 'none';
    }
}

// ========== NOTIFIKASI ==========
function showNotification(message, isError) {
    var notif = document.createElement('div');
    notif.style.cssText = `
        position: fixed;
        bottom: 80px;
        right: 20px;
        background: ${isError ? 'rgba(200,50,50,0.95)' : 'rgba(0,0,0,0.9)'};
        color: ${isError ? '#ffaaaa' : '#00aaff'};
        padding: 8px 15px;
        border-radius: 8px;
        font-size: 12px;
        z-index: 2000;
        border-left: 3px solid ${isError ? '#ff0000' : '#00aaff'};
        font-family: 'Segoe UI', sans-serif;
        pointer-events: none;
    `;
    notif.innerHTML = message;
    document.body.appendChild(notif);
    setTimeout(function() { notif.remove(); }, 4000);
}

// ========== LOAD GEOJSON ==========
function loadGeoJSON() {
    var fileName = './polygonn.geojson';
    
    console.log('📂 Memuat file:', fileName);
    showLoading();
    
    fetch(fileName)
        .then(function(response) {
            if (!response.ok) {
                throw new Error('File tidak ditemukan (HTTP ' + response.status + ')');
            }
            return response.json();
        })
        .then(function(data) {
            console.log('✅ GeoJSON berhasil dimuat');
            console.log('📊 Jumlah fitur:', data.features ? data.features.length : 0);
            
            if (!data.features || data.features.length === 0) {
                throw new Error('Tidak ada fitur dalam GeoJSON');
            }
            
            // Hitung statistik nilai _mean
            var meanValues = [];
            var stats = {
                'Sangat Tidak Efektif': 0,
                'Tidak Efektif': 0,
                'Cukup Efektif': 0,
                'Efektif': 0,
                'Sangat Efektif': 0,
                'Lainnya': 0
            };
            
            data.features.forEach(function(feature) {
                var mean = feature.properties?._mean ?? 0;
                meanValues.push(mean);
                var kelas = getClassFromMean(mean);
                stats[kelas.name] = (stats[kelas.name] || 0) + 1;
            });
            
            // Hitung min, max, rata-rata
            var minMean = Math.min.apply(null, meanValues);
            var maxMean = Math.max.apply(null, meanValues);
            var sumMean = meanValues.reduce(function(a, b) { return a + b; }, 0);
            var avgMean = sumMean / meanValues.length;
            
            console.log('📊 Statistik Nilai Efektivitas (_mean):');
            console.log('   Minimum:', minMean);
            console.log('   Maksimum:', maxMean);
            console.log('   Rata-rata:', avgMean.toFixed(4));
            console.log('📊 Distribusi Klasifikasi:', stats);
            
            // Tambahkan ke peta
            geoLayer = L.geoJSON(data, {
                style: styleFeature,
                onEachFeature: onEachFeature
            }).addTo(map);
            
            // Auto zoom ke batas data
            var bounds = geoLayer.getBounds();
            if (bounds.isValid()) {
                map.fitBounds(bounds, { padding: [20, 20] });
                console.log('📍 Bounds:', bounds);
            }
            
            hideLoading();
            showNotification('✅ ' + data.features.length + ' fitur berhasil dimuat');
        })
        .catch(function(error) {
            console.error('❌ Error:', error);
            hideLoading();
            showNotification('❌ Gagal memuat: ' + error.message, true);
        });
}

// ========== ZOOM KE KLASIFIKASI ==========
window.zoomToClass = function(className) {
    if (!geoLayer) {
        showNotification('Data masih dimuat...', false);
        return;
    }
    
    var bounds = null;
    var count = 0;
    
    geoLayer.eachLayer(function(layer) {
        if (layer.feature && layer.feature.properties) {
            var meanValue = layer.feature.properties._mean ?? 0;
            var layerClass = getClassFromMean(meanValue).name;
            if (layerClass === className) {
                var layerBounds = layer.getBounds();
                if (layerBounds.isValid()) {
                    if (!bounds) bounds = layerBounds;
                    else bounds.extend(layerBounds);
                    count++;
                }
            }
        }
    });
    
    if (bounds && count > 0) {
        map.fitBounds(bounds, { padding: [30, 30] });
        showNotification('🔍 Menampilkan ' + count + ' area ' + className, false);
    } else {
        showNotification('⚠️ Tidak ditemukan area dengan klasifikasi ' + className, false);
    }
};

// ========== LEGENDA INTERAKTIF ==========
function createLegendPanel() {
    var panel = document.createElement('div');
    panel.className = 'legend-panel';
    
    var legendItems = [
        { name: 'Sangat Tidak Efektif', color: '#d73027', range: '0,40 - 1,20', desc: 'Daya serap sangat rendah' },
        { name: 'Tidak Efektif', color: '#fc8d59', range: '1,21 - 1,90', desc: 'Daya serap rendah' },
        { name: 'Cukup Efektif', color: '#fee090', range: '1,91 - 2,50', desc: 'Daya serap sedang' },
        { name: 'Efektif', color: '#a6d96a', range: '2,51 - 3,10', desc: 'Daya serap baik' },
        { name: 'Sangat Efektif', color: '#1a9850', range: '3,11 - 3,90', desc: 'Daya serap sangat baik' }
    ];
    
    var html = '<h3>📊 EF EKTIVITAS RTH</h3>';
    html += '<p style="font-size: 10px; margin-bottom: 10px; color: #aaa;">Berdasarkan nilai <strong>_mean</strong> (daya serap polusi)</p>';
    
    for (var i = 0; i < legendItems.length; i++) {
        var item = legendItems[i];
        html += `
            <div class="legend-item" onclick="zoomToClass('${item.name}')">
                <div class="legend-color" style="background-color: ${item.color};"></div>
                <div class="legend-text">
                    <strong>${item.name}</strong>
                    <small>${item.range}</small>
                    <small style="display: block; color: #aaa;">${item.desc}</small>
                </div>
            </div>
        `;
    }
    
    html += `
        <h4>📋 Sumber Data</h4>
        <div class="legend-note">
            🔬 <strong>Polusi Udara:</strong> Sentinel-5P (NO₂, SO₂, CO)<br>
            🌳 <strong>RTH:</strong> Data Spasial RTH (Grid Hexagon)<br>
            ⚖️ <strong>Metode:</strong> CRITIC + AHP + Weighted Overlay<br>
            📐 <strong>Proyeksi:</strong> WGS84 (EPSG:4326)
        </div>
        <div class="legend-note">
            💡 <strong>Interaksi:</strong><br>
            • Klik area untuk melihat detail nilai efektivitas<br>
            • Hover untuk highlight area<br>
            • Klik legenda untuk zoom ke kelas
        </div>
    `;
    
    panel.innerHTML = html;
    document.body.appendChild(panel);
}

// ========== PANEL KOORDINAT ==========
function createCoordPanel() {
    var panel = document.createElement('div');
    panel.className = 'coord-panel';
    panel.id = 'coord-panel';
    panel.innerHTML = '📍 Lat: - | Lon: - | Zoom: -';
    document.body.appendChild(panel);
    
    map.on('mousemove', function(e) {
        panel.innerHTML = '📍 Lat: ' + e.latlng.lat.toFixed(6) + ' | Lon: ' + e.latlng.lng.toFixed(6) + ' | Zoom: ' + map.getZoom();
    });
    
    map.on('zoomend', function() {
        var zoom = map.getZoom();
        var panel = document.getElementById('coord-panel');
        if (panel) {
            var currentText = panel.innerHTML;
            panel.innerHTML = currentText.replace(/Zoom: \d+/, 'Zoom: ' + zoom);
        }
    });
}

// ========== INFO BADGE ==========
function createInfoBadge() {
    var badge = document.createElement('div');
    badge.className = 'info-badge';
    badge.innerHTML = '🌿 <span>WebGIS Efektivitas RTH</span> | Klasifikasi Daya Serap Polusi';
    document.body.appendChild(badge);
}

// ========== TOMBOL RESET ==========
function addResetButton() {
    var ResetControl = L.Control.extend({
        options: { position: 'topleft' },
        onAdd: function() {
            var container = L.DomUtil.create('div', 'leaflet-bar leaflet-control custom-control-btn');
            container.innerHTML = '<a href="#" title="Reset Peta">↺</a>';
            container.onclick = function(e) {
                e.preventDefault();
                if (geoLayer && geoLayer.getBounds().isValid()) {
                    map.fitBounds(geoLayer.getBounds());
                } else {
                    map.setView([-6.2, 106.8], 11);
                }
                showNotification('🔄 Tampilan peta direset', false);
            };
            return container;
        }
    });
    map.addControl(new ResetControl());
}

// ========== SCALE BAR ==========
L.control.scale({
    metric: true,
    imperial: false,
    position: 'bottomleft'
}).addTo(map);

// ========== INITIALISASI ==========
function init() {
    createLegendPanel();
    createCoordPanel();
    createInfoBadge();
    addResetButton();
    loadGeoJSON();
}

// Jalankan ketika halaman siap
document.addEventListener('DOMContentLoaded', init);