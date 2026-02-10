document.addEventListener('DOMContentLoaded', () => {

  /* ======================================================
     === CONFIGURAÇÃO =====================================
  ====================================================== */
  const opcaoComerAqui = document.getElementById('comerAqui');
  const opcaoParaLevar = document.getElementById('paraLevar');
  const API_BASE = "http://localhost:3000"; // URL do Node

  /* ======================================================
     === REDIRECIONAMENTOS ================================
  ====================================================== */

  // Redireciona para a página correta ao clicar
  opcaoComerAqui.addEventListener('click', () => {
    window.location.href = '/HTML/PagamentoAqui.html';
  });

  /* ======================================================
     === RECUPERA DADOS DO PEDIDO =========================
  ====================================================== */

  // 🔹 Recupera dados do pedido salvos no localStorage
  const nomeCliente = localStorage.getItem("nomeCliente");
  const token = localStorage.getItem("tokenPedido");
  const idPedido = localStorage.getItem("idPedido");

  // 🔧 AJUSTE: proteção caso o usuário atualize a página ou perca sessão
  if (!token || !idPedido) {
    alert("Sessão do pedido expirada. Faça o pedido novamente.");
    window.location.href = "/HTML/pedi.html";
    return;
  }

  /* ======================================================
     === ATUALIZA UI ======================================
  ====================================================== */

  // Atualiza textos na tela
  document.getElementById("mensagemCliente").textContent =
    `Escolha a opção, ${nomeCliente}`;

  document.getElementById("tokenPedido").textContent =
    `Token do pedido: ${token}`;

  /* ======================================================
     === CANCELAR PEDIDO ==================================
  ====================================================== */

  // Botão cancelar pedido
  const cancelarBtn = document.getElementById("cancelarPedido");

  cancelarBtn.addEventListener("click", async () => {

    // 🔹 Confirmação do usuário
    if (!confirm("Deseja realmente cancelar o pedido?")) return;

    try {
      // 🔧 AJUSTE: usa SOMENTE o token salvo (não busca novamente no backend)
      const res = await fetch(
        `${API_BASE}/api/pedido/token/${token}`,
        { method: "DELETE" }
      );

      if (!res.ok) throw new Error("Erro ao cancelar pedido");

      // 🔧 AJUSTE: limpa completamente a sessão do pedido
      localStorage.removeItem("tokenPedido");
      localStorage.removeItem("idPedido");

      alert("Pedido cancelado com sucesso!");
      window.location.href = "/pedi.html";

    } catch (err) {
      console.error(err);
      alert("Erro ao cancelar pedido.");
    }
  });

  /* ======================================================
     === LOCALIZAÇÃO (PARA LEVAR) =========================
  ====================================================== */

  // Elementos
  const containerLocalizacao = document.getElementById('containerLocalizacao');
  const btnSalvarLocalizacao = document.getElementById('btnSalvarLocalizacao');

  // Mostrar container de localização ao clicar em "Para Levar"
  opcaoParaLevar.addEventListener('click', () => {
    containerLocalizacao.style.display = 'block';
  });

  /* ======================================================
     === SALVAR LOCALIZAÇÃO ===============================
  ====================================================== */

  btnSalvarLocalizacao.addEventListener('click', async () => {

    const rua = document.getElementById('rua').value.trim();
    const bairro = document.getElementById('bairro').value.trim();
    const numero = document.getElementById('numero').value.trim();

    if (!rua || !bairro || !numero) {
      alert("Preencha todos os campos!");
      return;
    }

    try {
      // 🔧 AJUSTE: usa DIRETAMENTE o idPedido salvo no localStorage
      const resEndereco = await fetch(`${API_BASE}/api/endereco`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          idPed: idPedido,
          rua,
          bairro,
          num: numero
        })
      });

      if (!resEndereco.ok) throw new Error("Erro ao salvar endereço");

      alert("Endereço salvo com sucesso!");

      // Redireciona para a tela de pagamento
      window.location.href = '/HTML/PagamentoLevar.html';

    } catch (err) {
      console.error(err);
      alert(err.message || "Erro ao salvar endereço");
    }
  });

});
