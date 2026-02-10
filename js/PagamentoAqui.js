document.addEventListener('DOMContentLoaded', () => {
  const btnPix = document.getElementById('btnPix');
  const btnCartao = document.getElementById('btnCartao');
  const btnDinheiro = document.getElementById('btnDinheiro');
  const pixInfo = document.getElementById('pixInfo');
  const mensagem = document.getElementById('mensagem');

  // PIX: gira e mostra informações
  btnPix.addEventListener('click', () => {
    btnPix.classList.add('girar');

    setTimeout(() => {
      pixInfo.style.display = 'block';
      mensagem.style.display = 'block';
    }, 800);
  });

  // Cartão e Dinheiro: apenas mostra mensagem
  [btnCartao, btnDinheiro].forEach(btn => {
    btn.addEventListener('click', () => {
      mensagem.style.display = 'block';
    });
  });
});
