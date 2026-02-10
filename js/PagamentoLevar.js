document.addEventListener('DOMContentLoaded', () => {
  const btnPix = document.getElementById('btnPix');
  const pixInfo = document.getElementById('pixInfo');

  btnPix.addEventListener('click', () => {
    // Adiciona animação de giro
    btnPix.classList.add('girar');

    // Mostra o QR Code e as informações após o giro
    setTimeout(() => {
      pixInfo.style.display = 'block';
    }, 800);
  });
});
