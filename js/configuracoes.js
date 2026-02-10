const nomeSpan = document.getElementById("nomeAtual");
const telefoneSpan = document.getElementById("telefoneAtual");
const btnEditar = document.getElementById("btnEditar");
const inputsEditar = document.getElementById("inputsEditar");
const chkNome = document.getElementById("chkNome");
const chkTelefone = document.getElementById("chkTelefone");
const inputNome = document.getElementById("inputNome");
const inputTelefone = document.getElementById("inputTelefone");
const btnSalvar = document.getElementById("btnSalvar");

const idCliente = localStorage.getItem("idCliente");

// Função para carregar dados do cliente
async function carregarDados() {
  try {
    const resp = await fetch(`http://localhost:3000/api/cliente/${idCliente}`);
    const data = await resp.json();
    nomeSpan.textContent = data.nome;
    telefoneSpan.textContent = data.telefone;
  } catch (err) {
    console.error("Erro ao carregar dados:", err);
  }
}

// Mostrar inputs quando a checkbox é marcada
chkNome.addEventListener("change", ()=> inputNome.style.display = chkNome.checked ? "block" : "none");
chkTelefone.addEventListener("change", ()=> inputTelefone.style.display = chkTelefone.checked ? "block" : "none");

// Mostrar checkboxes e inputs ao clicar em Editar
btnEditar.addEventListener("click", () => inputsEditar.style.display = "block");

// Salvar alterações
btnSalvar.addEventListener("click", async () => {
  const novosDados = {};
  if(chkNome.checked && inputNome.value.trim() !== "") novosDados.nome = inputNome.value.trim();
  if(chkTelefone.checked && inputTelefone.value.trim() !== "") novosDados.telefone = inputTelefone.value.trim();

  if(Object.keys(novosDados).length === 0){
    alert("Nenhuma alteração feita!");
    return;
  }

  try {
    const resp = await fetch(`http://localhost:3000/api/cliente/${idCliente}`, {
      method:"PUT",
      headers:{"Content-Type":"application/json"},
      body: JSON.stringify(novosDados)
    });
    const data = await resp.json();
    if(resp.ok){
      alert("Alterações salvas com sucesso!");
      carregarDados(); // Atualiza a tela imediatamente
      // Limpar inputs e checkboxes
      chkNome.checked = false; chkTelefone.checked = false;
      inputNome.value = ""; inputTelefone.value = "";
      inputNome.style.display = "none"; inputTelefone.style.display = "none";
      inputsEditar.style.display = "none";
    } else {
      alert("Erro ao salvar alterações: "+data.error);
    }
  } catch(err){
    console.error(err);
    alert("Erro na conexão");
  }
});

const btnVoltar = document.getElementById('btnVoltar');
btnVoltar.addEventListener('click', () => {
  window.location.href = '/HTML/PEDI.html'; // ou o nome da sua tela de pedidos
});

carregarDados();
