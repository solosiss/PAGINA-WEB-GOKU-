/* ===========================
   GALERÍA / LIGHTBOX
=========================== */

function placeholderHTML(label) {
  return `<div class="gallery-placeholder">
    <span class="icon">🖼️</span>
    <span>${label}</span>
    <span style="font-size:0.72rem;opacity:0.6">Agrega la imagen en assets/images/</span>
  </div>`;
}

function openLightbox(item) {
  const img = item.querySelector('img');
  if (!img || !img.complete || img.naturalWidth === 0) return;
  document.getElementById('lightboxImg').src = img.src;
  document.getElementById('lightboxImg').alt = img.alt;
  document.getElementById('lightbox').classList.add('open');
}

function closeLightbox() {
  document.getElementById('lightbox').classList.remove('open');
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeLightbox();
});

/* ===========================
   REPRODUCTOR DE AUDIO
=========================== */

const audios = [
  document.getElementById('audio0'),
  document.getElementById('audio1'),
  document.getElementById('audio2'),
];
let currentPlaying = null;

function fmt(secs) {
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

audios.forEach((audio, i) => {
  if (!audio) return;
  audio.addEventListener('loadedmetadata', () => {
    document.getElementById(`dur${i}`).textContent = fmt(audio.duration);
    document.getElementById(`time${i}`).textContent = `0:00 / ${fmt(audio.duration)}`;
  });
  audio.addEventListener('timeupdate', () => {
    if (!audio.duration) return;
    const pct = (audio.currentTime / audio.duration) * 100;
    document.getElementById(`bar${i}`).value = pct;
    document.getElementById(`time${i}`).textContent = `${fmt(audio.currentTime)} / ${fmt(audio.duration)}`;
  });
  audio.addEventListener('ended', () => {
    document.querySelector(`.play-btn[onclick="togglePlay(${i})"]`).textContent = '▶';
    currentPlaying = null;
  });
});

function togglePlay(i) {
  const audio = audios[i];
  if (!audio) return;

  if (!audio.src || audio.error) {
    alert('Archivo de audio no encontrado. Agrega el archivo en public/assets/audio/');
    return;
  }

  const btn = document.querySelector(`.play-btn[onclick="togglePlay(${i})"]`);

  if (!audio.paused) {
    audio.pause();
    btn.textContent = '▶';
    currentPlaying = null;
    return;
  }

  // Pausa cualquier otro en reproducción
  if (currentPlaying !== null && currentPlaying !== i) {
    audios[currentPlaying].pause();
    document.querySelector(`.play-btn[onclick="togglePlay(${currentPlaying})"]`).textContent = '▶';
  }

  audio.play().catch(() => {
    alert('No se pudo reproducir el audio. Verifica que el archivo existe en public/assets/audio/');
  });
  btn.textContent = '⏸';
  currentPlaying = i;
}

function seek(i, value) {
  const audio = audios[i];
  if (!audio || !audio.duration) return;
  audio.currentTime = (value / 100) * audio.duration;
}

/* ===========================
   TARJETA DE CRÉDITO — PREVIEW
=========================== */

function formatCardNumber(input) {
  let raw = input.value.replace(/\D/g, '').slice(0, 16);
  let formatted = raw.replace(/(.{4})/g, '$1 ').trim();
  input.value = formatted;

  const display = raw.padEnd(16, '•').replace(/(.{4})/g, '$1 ').trim();
  document.getElementById('previewNumber').textContent = display;

  // Detectar tipo de tarjeta y cambiar color de preview
  const preview = document.getElementById('cardPreview');
  const typeEl = document.getElementById('previewType');
  preview.className = 'card-preview';

  if (/^4/.test(raw)) {
    typeEl.textContent = 'VISA';
    preview.classList.add('gold-card');
  } else if (/^5[1-5]/.test(raw)) {
    typeEl.textContent = 'MC';
    preview.classList.add('red-card');
  } else if (/^3[47]/.test(raw)) {
    typeEl.textContent = 'AMEX';
  } else if (/^6/.test(raw)) {
    typeEl.textContent = 'DISC';
  } else {
    typeEl.textContent = '';
  }
}

function updatePreviewHolder(value) {
  const holder = value.toUpperCase().trim() || 'NOMBRE APELLIDO';
  document.getElementById('previewHolder').textContent = holder.slice(0, 22);
}

function formatExpiry(input) {
  let raw = input.value.replace(/\D/g, '').slice(0, 4);
  if (raw.length >= 3) {
    raw = raw.slice(0, 2) + '/' + raw.slice(2);
  }
  input.value = raw;

  const display = raw || 'MM/AA';
  document.getElementById('previewExpiry').textContent = display;
}

/* ===========================
   ENVÍO DEL PAGO AL BACKEND
=========================== */

async function submitPayment(e) {
  e.preventDefault();

  const cardNumber = document.getElementById('cardNumber').value;
  const cardHolder = document.getElementById('cardHolder').value;
  const expiry = document.getElementById('expiry').value;
  const cvv = document.getElementById('cvv').value;

  const resultEl = document.getElementById('payResult');
  const btn = document.getElementById('payBtn');

  resultEl.className = 'payment-result';
  resultEl.style.display = 'none';
  btn.disabled = true;
  btn.textContent = 'Procesando...';

  try {
    const res = await fetch('/api/payment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cardNumber, cardHolder, expiry, cvv }),
    });

    const data = await res.json();

    resultEl.textContent = data.success
      ? `✓ ${data.message} (${data.cardType} ···· ${data.lastFour})`
      : `✗ ${data.message}`;

    resultEl.className = `payment-result ${data.success ? 'success' : 'error'}`;

    if (data.success) {
      document.getElementById('paymentForm').reset();
      document.getElementById('previewNumber').textContent = '•••• •••• •••• ••••';
      document.getElementById('previewHolder').textContent = 'NOMBRE APELLIDO';
      document.getElementById('previewExpiry').textContent = 'MM/AA';
      document.getElementById('previewType').textContent = '';
      document.getElementById('cardPreview').className = 'card-preview';
    }
  } catch {
    resultEl.textContent = '✗ Error de conexión con el servidor.';
    resultEl.className = 'payment-result error';
  } finally {
    btn.disabled = false;
    btn.textContent = 'Procesar Pago';
  }
}
