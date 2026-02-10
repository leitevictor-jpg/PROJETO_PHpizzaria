const form = document.querySelector(".form-box.login form");

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const login = form.querySelector('input[type="text"]').value.trim();
  const senha = form.querySelector('input[type="password"]').value.trim();

  if (!login || !senha) {
    alert("Preencha todos os campos!");
    return;
  }

  try {
    const resp = await fetch("http://localhost:3000/api/gerente/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ login, senha })
    });

    const data = await resp.json();

    if (!resp.ok) {
      alert(data.error);
      return;
    }

    // login ok
    window.location.href = "/HTML/adm.html";

  } catch (err) {
    console.error(err);
    alert("Erro no servidor");
  }
});
