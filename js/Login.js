const BASE_URL = "http://localhost:3000";

const wrapper = document.querySelector('.wrapper');
const loginLink = document.querySelector('.login-link');
const registerLink = document.querySelector('.register-link');

registerLink.addEventListener('click', () => wrapper.classList.add('active'));
loginLink.addEventListener('click', () => wrapper.classList.remove('active'));

const loginForm = document.querySelector('.form-box.login form');
const registerForm = document.querySelector('.form-box.register form');

// ==================== LOGIN =====================
loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const nome = loginForm.querySelector('input[type="text"]').value.trim();
  const senha = loginForm.querySelector('input[type="password"]').value.trim();

  if (!nome || !senha) {
    alert('Preencha todos os campos!');
    return;
  }

  try {
    const response = await fetch(`${BASE_URL}/api/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nome, senha })
    });

    const data = await response.json();

    if (data.success) {
      localStorage.setItem("idCliente", data.idCliente);
      localStorage.setItem("nomeCliente", data.nome);
      window.location.href = '/HTML/PEDI.html';
    } else {
      alert(data.error || 'Usuário ou senha incorretos.');
    }
  } catch (error) {
    console.error('Erro ao conectar com o servidor:', error);
    alert('Erro de conexão com o servidor.');
  }
});

// ==================== CADASTRO ====================
registerForm.addEventListener('submit', async (e) => {
  e.preventDefault();

  const inputs = registerForm.querySelectorAll('input[type="text"]');
  const nome = inputs[0].value.trim();
  const telefone = inputs[1].value.trim();
  const senha = registerForm.querySelector('input[type="password"]').value.trim();

  if (!nome || !telefone || !senha) {
    alert('Preencha todos os campos!');
    return;
  }

  try {
    const response = await fetch(`${BASE_URL}/api/cadastro`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nome, telefone, senha })
    });

    const data = await response.json();

    if (data.success) {
      localStorage.setItem("idCliente", data.cliente.idCliente);
      localStorage.setItem("nomeCliente", data.cliente.nome);
      window.location.href = '/HTML/PEDI.html';
    } else {
      alert(data.error || 'Erro ao cadastrar.');
    }
  } catch (error) {
    console.error('Erro ao conectar com o servidor:', error);
    alert('Erro de conexão com o servidor.');
  }
});
