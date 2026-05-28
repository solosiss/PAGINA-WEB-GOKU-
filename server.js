const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function luhnCheck(cardNumber) {
  const digits = cardNumber.replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let isEven = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let digit = parseInt(digits[i], 10);
    if (isEven) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    isEven = !isEven;
  }
  return sum % 10 === 0;
}

function detectCardType(number) {
  const n = number.replace(/\D/g, '');
  if (/^4/.test(n)) return 'Visa';
  if (/^5[1-5]/.test(n)) return 'Mastercard';
  if (/^3[47]/.test(n)) return 'American Express';
  if (/^6(?:011|5)/.test(n)) return 'Discover';
  return 'Desconocida';
}

// Procesa pago — no almacena ningún dato en ningún lugar
app.post('/api/payment', (req, res) => {
  const { cardNumber, cardHolder, expiry, cvv } = req.body;

  if (!cardNumber || !cardHolder || !expiry || !cvv) {
    return res.status(400).json({ success: false, message: 'Todos los campos son requeridos.' });
  }

  const digits = cardNumber.replace(/\D/g, '');

  if (!luhnCheck(digits)) {
    return res.status(400).json({ success: false, message: 'Número de tarjeta inválido.' });
  }

  const [month, year] = expiry.split('/');
  const expiryDate = new Date(2000 + parseInt(year), parseInt(month) - 1, 1);
  if (expiryDate < new Date()) {
    return res.status(400).json({ success: false, message: 'La tarjeta está vencida.' });
  }

  if (!/^\d{3,4}$/.test(cvv)) {
    return res.status(400).json({ success: false, message: 'CVV inválido.' });
  }

  const cardType = detectCardType(digits);
  const lastFour = digits.slice(-4);

  return res.json({
    success: true,
    message: '¡Pago procesado exitosamente!',
    cardType,
    lastFour,
  });
});

app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
});
