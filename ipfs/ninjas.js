// Draw the ninja profiles locally so the guide works offline.
const palettes = [
  ['#ffca66', '#382142', '#ffb67d', '#f4425b'],
  ['#8edbc8', '#143452', '#d98b5f', '#fff4a3'],
  ['#c5b3ff', '#302054', '#ffc38f', '#9364ff'],
  ['#ffabc5', '#51233e', '#e89b64', '#fff1ce'],
  ['#3564f8', '#111b3b', '#ffce9a', '#b9e6ff']
];
function ninja(canvas, index) {
  const ctx = canvas.getContext('2d');
  const [bg, hood, skin, band] = palettes[index];
  function block(color, x, y, width, height) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
  }
  block(bg, 0, 0, 16, 16);
  if (index % 2 === 1) {
    ctx.translate(16, 0);
    ctx.scale(-1, 1);
  }
  // Headband tails, shoulders and hood.
  block(band, 12, 5, 3, 1);
  block(band, 14, 4, 2, 1);
  block(band, 13, 6, 1, 2);
  block(band, 14, 8, 1, 1);
  block(hood, 3, 14, 10, 2);
  block(hood, 5, 13, 6, 1);
  block(hood, 5, 1, 6, 1);
  block(hood, 4, 2, 8, 1);
  block(hood, 3, 3, 10, 8);
  block(hood, 4, 11, 8, 1);
  block(hood, 5, 12, 6, 1);
  block('#ffffff24', 4, 3, 1, 1);
  block('#ffffff24', 5, 2, 4, 1);
  block(band, 3, 4, 10, 2);
  block('#ffffff55', 4, 4, 4, 1);
  // The mask leaves a narrow opening for the eyes.
  block(skin, 4, 7, 8, 2);
  block(skin, 5, 9, 6, 1);
  block(hood, 7, 9, 2, 1);
  block('#171935', 5, 7, 1, 2);
  block('#171935', 10, 7, 1, 2);
  if (index === 1 || index === 4) {
    block(hood, 6, 7, 1, 1);
    block(hood, 9, 7, 1, 1);
  }
  block('#ffffff24', 5, 10, 3, 1);
  block(band, 5, 13, 6, 1);
  block(band, 7, 14, 2, 1);
}
