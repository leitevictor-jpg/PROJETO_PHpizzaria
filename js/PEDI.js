document.addEventListener("DOMContentLoaded", () => {

/* ======================================================
   === CONFIGURAÇÃO =====================================
====================================================== */
let pizzas = [];
let cart = [];

const API_BASE = "http://localhost:3000";

const priceBySize = { P: 15, M: 20, G: 25 };
const slicesBySize = { P: 6, M: 8, G: 10 };

let activeIndex = null;
let activeSize = "M";

// Controle de notificações
let lastStatusMap = {};           // guarda status anterior por token
let pedidosComMudancas = new Set();// tokens com alteração não vista
let notifCount = 0;

/* ======================================================
   === ELEMENTOS ========================================
====================================================== */
const container = document.getElementById("container-pizzas");

const cartFab = document.getElementById("cartFab");
const cartCount = document.getElementById("cartCount");
const cartDrawer = document.getElementById("cartDrawer");
const cartList = document.getElementById("cartList");
const cartTotal = document.getElementById("cartTotal");
const checkoutBtn = document.getElementById("checkoutBtn");

const details = document.getElementById("details");
const detailsName = document.getElementById("details-name");
const detailsFlavor = document.getElementById("details-flavor");
const detailsEmoji = document.getElementById("details-emoji");
const pizzaSVGwrap = document.getElementById("pizzaSVGwrap");
const sizeBtns = document.getElementById("sizeBtns");
const priceEl = document.getElementById("price");
const addBtn = document.getElementById("addBtn");
const selectedQty = document.getElementById("selectedQty");

const navBtns = document.querySelectorAll(".nav-btn");
const pedidosContainer = document.getElementById("pedidosContainer");
const btnConfig = document.getElementById("btnConfig");
const sairBtn = document.getElementById("sairBtn");
const notifPedidos = document.getElementById("notifPedidos");

/* ======================================================
   === CARREGAR PIZZAS =================================
====================================================== */
async function carregarPizzas() {
  container.innerHTML = "";

  try {
    const res = await fetch(`${API_BASE}/api/pizzas`);
    pizzas = await res.json();
  } catch (err) {
    container.innerHTML = "<p>Erro ao carregar pizzas.</p>";
    return;
  }

  pizzas.forEach((pizza, index) => {
    const card = document.createElement("div");
    card.className = "pizza-card";
    card.innerHTML = `
      <div class="pizza-img">
        <img src="${pizza.imagem}">
      </div>
      <div class="pizza-name">${pizza.sabor}</div>
      <div class="pizza-flavor">${pizza.descricao || ""}</div>
    `;
    card.onclick = () => openDetails(index);
    container.appendChild(card);
  });

  container.style.display = "grid";
}

/* ======================================================
   === DETALHES ========================================
====================================================== */
function openDetails(index) {
  activeIndex = index;
  activeSize = "M";

  const p = pizzas[index];

  detailsEmoji.innerHTML = `<img src="${p.imagem}" style="width:56px;height:56px;border-radius:8px">`;
  detailsName.textContent = p.sabor;
  
  setActiveSize("M");
  renderPizzaSVG(slicesBySize.M);
  priceEl.textContent = priceBySize.M.toFixed(2);

  updateSelectedQty();
  details.classList.remove("hidden");

  container.classList.add("shifted-left");
}

function closeDetails() {
  details.classList.add("hidden");
  container.classList.remove("shifted-left");
}

/* ======================================================
   === TAMANHOS ========================================
====================================================== */
function setActiveSize(size) {
  activeSize = size;
  sizeBtns.querySelectorAll("button").forEach(btn =>
    btn.classList.toggle("active", btn.dataset.size === size)
  );
}

sizeBtns.addEventListener("click", e => {
  const btn = e.target.closest("button");
  if (!btn) return;

  setActiveSize(btn.dataset.size);
  renderPizzaSVG(slicesBySize[activeSize]);
  priceEl.textContent = priceBySize[activeSize].toFixed(2);
  updateSelectedQty();
});

/* ======================================================
   === SVG DA PIZZA ====================================
====================================================== */
function renderPizzaSVG(slices) {
  const size = 200, r = 80, cx = 100, cy = 100;
  let paths = "";
  const ang = (2 * Math.PI) / slices;

  for (let i = 0; i < slices; i++) {
    const a1 = -Math.PI / 2 + i * ang;
    const a2 = a1 + ang;

    paths += `
      <path d="M ${cx} ${cy}
      L ${cx + r * Math.cos(a1)} ${cy + r * Math.sin(a1)}
      A ${r} ${r} 0 0 1
      ${cx + r * Math.cos(a2)} ${cy + r * Math.sin(a2)} Z"
      fill="${i % 2 ? '#f6c36b' : '#f0b84b'}"
      stroke="#ce8b2f"/>
    `;
  }

  pizzaSVGwrap.innerHTML = `<svg width="200" height="200">${paths}</svg>`;
}

/* ======================================================
   === CARRINHO ========================================
====================================================== */
function updateSelectedQty() {
  if (activeIndex === null) return;
  const p = pizzas[activeIndex];
  const item = cart.find(
    i => i.idPizza === p.idpizza && i.size === activeSize
  );
  selectedQty.textContent = item ? item.qtd : 0;
}

addBtn.addEventListener("click", () => {
  if (activeIndex === null) return;

  const p = pizzas[activeIndex];
  let item = cart.find(i => i.idPizza === p.idpizza && i.size === activeSize);

  if (item) item.qtd++;
  else {
    cart.push({
      idPizza: p.idpizza,
      sabor: p.sabor,   
      imagem: p.imagem,
      size: activeSize,
      price: priceBySize[activeSize],
      qtd: 1
    });
  }

  updateCartUI();
  updateSelectedQty();
});

function updateCartUI() {
  cartList.innerHTML = "";
  let total = 0;
  let qtd = 0;

  cart.forEach((it, idx) => {
    total += it.price * it.qtd;
    qtd += it.qtd;

    const div = document.createElement("div");
    div.className = "cart-item";
    div.innerHTML = `
      <img src="${it.imagem}" style="width:32px;border-radius:6px">
      <div>
        <strong>${it.sabor} (${it.size})</strong><br>
        ${it.qtd} x R$ ${it.price.toFixed(2)}
      </div>
      <button>Remover</button>
    `;

    div.querySelector("button").onclick = () => {
      cart.splice(idx, 1);
      updateCartUI();
      updateSelectedQty();
    };

    cartList.appendChild(div);
  });

  cartCount.textContent = qtd;
  cartTotal.textContent = total.toFixed(2);
}

cartFab.onclick = () => {
  cartDrawer.classList.toggle("open");
  document.body.classList.toggle("cart-open");
};

/* ======================================================
   === FAZER PEDIDO ========================================
====================================================== */
checkoutBtn.addEventListener("click", finalizarPedido);

function finalizarPedido() {
  if (cart.length === 0) {
    alert("Seu carrinho está vazio!");
    return;
  }

  let resumo = "CONFIRMAR PEDIDO:\n\n";
  let total = 0;

  cart.forEach(item => {
    const subtotal = item.price * item.qtd;
    total += subtotal;
    resumo += `${item.sabor} - ${item.size} - ${item.qtd}\n`;
  });

  resumo += `\nTotal: R$ ${total.toFixed(2)}`;

  const confirmar = confirm(resumo);

  if (!confirmar) return;

  enviarPedido(total);
}

/* ======================================================
   === ENVIAR AO BACK =======================================
====================================================== */
async function enviarPedido(valorTotal) {
  const idCliente = localStorage.getItem("idCliente");
  if (!idCliente) {
    alert("Cliente não identificado. Faça login novamente.");
    return;
  }

  const itens = cart.map(item => ({
    idPizza: item.idPizza,
    tamanho: item.size,
    quantidade: item.qtd,
    valor: item.price
  }));

  try {
    const res = await fetch("http://localhost:3000/api/pedido", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idCliente, itens })
    });

   const data = await res.json();

    if (!res.ok) {
      alert(data.error || "Erro ao registrar pedido");
      return;
    }

    // 🔹 SALVA DADOS DO PEDIDO
    localStorage.setItem("tokenPedido", data.token);
    localStorage.setItem("idPedido", data.idped);
    localStorage.setItem("nomeCliente", data.nomeCliente);

    cart = [];
    updateCartUI();

    // 🔹 REDIRECIONA
    window.location.href = "/HTML/confirmar.html";


  } catch (err) {
    console.error(err);
    alert("Erro de conexão com o servidor");
  }
}

/* ======================================================
   === MEUS PEDIDOS =====================================
====================================================== */
async function carregarPedidos() {
  const idCliente = localStorage.getItem("idCliente");
  if (!idCliente) {
    pedidosContainer.textContent = "Cliente não identificado.";
    return;
  }

  try {
    const resp = await fetch(`http://localhost:3000/api/pedidos/${idCliente}`);
    const pedidos = await resp.json();

    pedidosContainer.innerHTML = "";

    if (!pedidos || pedidos.length === 0) {
      pedidosContainer.textContent = "Nenhum pedido encontrado.";
      return;
    }

    pedidos.forEach((pedido, index) => {


      // 🔴 se já estiver cancelado, não mostra
      if (pedido.status === "CANCELADO") return;

      const wrapper = document.createElement("div");
      wrapper.className = "pedido-wrapper";

      /* ================= BOTÃO DO PEDIDO ================= */
      const pedidoBtn = document.createElement("button");
      pedidoBtn.className = "pedido-titulo";
      pedidoBtn.innerHTML = `PEDIDO ${index + 1} — Token: ${pedido.token}`;
      wrapper.appendChild(pedidoBtn);

      /* ================= TABELA ================= */
      const table = document.createElement("table");
      table.style.display = "none";
      table.dataset.token = pedido.token;


      let totalPedido = 0;

      table.innerHTML = `
        <thead>
          <tr data-status-row="${pedido.token}">
            <th colspan="5" style="text-align:right">
              <span
                class="status-badge status-${pedido.status.toLowerCase()}"
                data-status-token="${pedido.token}"
              >
                ${pedido.status.replace("_", " ")}
              </span>
            </th>
          </tr>
          <tr>
            <th>Sabor</th>
            <th>Tamanho</th>
            <th>Qtd</th>
            <th>Valor Unit.</th>
            <th>Subtotal</th>
          </tr>
        </thead>
        <tbody>
          ${pedido.itens.map(it => {
            const subtotal = Number(it.valor);
            const valorUnitario = subtotal / it.quantidade;
            totalPedido += subtotal;

            return `
              <tr>
                <td>${it.sabor}</td>
                <td>${it.tamanho}</td>
                <td>${it.quantidade}</td>
                <td>R$ ${valorUnitario.toFixed(2)}</td>
                <td>R$ ${subtotal.toFixed(2)}</td>
              </tr>
            `;
          }).join("")}
          <tr>
            <td colspan="4" style="text-align:right;font-weight:700">
              TOTAL:
            </td>
            <td style="font-weight:700">
              R$ ${totalPedido.toFixed(2)}
            </td>
          </tr>
        </tbody>
      `;

      /* ================= EVENTOS ================= */
      pedidoBtn.addEventListener("click", () => {
        const abriu = table.style.display === "none";

        // abre / fecha tabela
        table.style.display = abriu ? "table" : "none";

        const token = pedido.token;

        // 👉 só faz algo se está abrindo AGORA
        if (abriu && pedidosComMudancas.has(token)) {

          const row = table.querySelector(
            `[data-status-row="${token}"]`
          );

          if (row) {
            // aplica o verde UMA ÚNICA VEZ
            row.classList.add("status-highlight");

            setTimeout(() => {
              row.classList.remove("status-highlight");
            }, 2500);
          }

          // 🔥 remove do controle para nunca mais repetir
          pedidosComMudancas.delete(token);
          atualizarUINotificacoes();
        }
      });



      /* ================= APPEND ================= */
      pedidosContainer.appendChild(wrapper);
      pedidosContainer.appendChild(table);
    });

  } catch (err) {
    console.error(err);
    pedidosContainer.textContent = "Erro ao carregar pedidos.";
  }
}


/* ======================================================
   === VERIFICAR MUDANÇAS =================================
====================================================== */
async function verificarMudancas() {
  const idCliente = localStorage.getItem("idCliente");
  if (!idCliente) return;

  try {
    const res = await fetch(`http://localhost:3000/api/pedidos/${idCliente}`);
    const pedidos = await res.json();

    pedidos.forEach(pedido => {
    const token = pedido.token;
    const statusAtual = pedido.status;

    if (lastStatusMap[token] && lastStatusMap[token] !== statusAtual) {
      pedidosComMudancas.add(token);

      atualizarStatusTabela(token, statusAtual);
    }

  lastStatusMap[token] = statusAtual;
});

    atualizarUINotificacoes();

  } catch (err) {
    console.error("Erro ao verificar mudanças:", err);
  }
}

function atualizarUINotificacoes() {
  // Atualiza botões dos pedidos
  document.querySelectorAll(".pedido-titulo").forEach(btn => {
    const token = btn.textContent.split("Token:")[1].trim();
    if (pedidosComMudancas.has(token)) {
      btn.style.backgroundColor = "#c0392b"; // vermelho fosco
    } else {
      btn.style.backgroundColor = ""; // volta ao estilo CSS original
    }
  });

  // Atualiza bolinha
  const qtd = pedidosComMudancas.size;
  if (qtd > 0) {
    notifPedidos.textContent = qtd;
    notifPedidos.classList.remove("hidden");
  } else {
    notifPedidos.classList.add("hidden");
  }
}

/* ======================================================
   === NAVEGAÇÃO =======================================
====================================================== */
navBtns.forEach(btn => {
  btn.addEventListener("click", () => {

    navBtns.forEach(b => b.classList.remove("active"));
    btn.classList.add("active");

    if (btn.id === "btnMeusPedidos") {

      details.classList.add("hidden");
      cartDrawer.classList.remove("open");
      document.body.classList.remove("cart-open");
      pedidosContainer.classList.add("show");
      container.style.display = "none";

      checkoutBtn.style.display = "none";
      cartFab.style.display = "none";

      carregarPedidos();

    } else {

      pedidosContainer.classList.remove("show");
      pedidosContainer.innerHTML = "";
      container.style.display = "grid";

      checkoutBtn.style.display = "block";
      cartFab.style.display = "flex";
    }

  });
});

sairBtn.onclick = () => window.location.href = "/HTML/Login.html";

btnConfig.onclick = () => {
  window.location.href = "/HTML/configuracoes.html";
};


/* ======================================================
   === ATUALIZAR TABELA =================================
====================================================== */

function atualizarStatusTabela(token, novoStatus) {
  const badge = document.querySelector(
    `[data-status-token="${token}"]`
  );

  const row = document.querySelector(
    `[data-status-row="${token}"]`
  );

  // atualiza texto/classe se existir
  if (badge) {
    badge.textContent = novoStatus.replace("_", " ");
    badge.classList.remove(
      "status-pendente",
      "status-em_preparo",
      "status-finalizado"
    );
    badge.classList.add(`status-${novoStatus.toLowerCase()}`);
  }

  // se a linha existir, aplica destaque
  if (row) {
    row.classList.remove("status-highlight");
    void row.offsetWidth;
    row.classList.add("status-highlight");

    setTimeout(() => {
      row.classList.remove("status-highlight");
    }, 2500);
  }
}







/* ======================================================
   === INIT ============================================
====================================================== */
carregarPizzas();
verificarMudancas();
setInterval(verificarMudancas, 3000);

});
