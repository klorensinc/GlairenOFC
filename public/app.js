const chatHistory = [];

document.querySelectorAll(".nav-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".nav-btn").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(btn.dataset.tab).classList.add("active");
  });
});

async function loadSystemData() {
  try {
    const [modelsRes, provRes] = await Promise.all([
      fetch("/api/models"),
      fetch("/api/providers")
    ]);
    const models = await modelsRes.json();
    const providers = await provRes.json();

    const select = document.getElementById("modelSelect");
    select.innerHTML = `<option value="">Smart Router (Avtomatik Fallback)</option>`;
    models.forEach(m => {
      select.innerHTML += `<option value="${m.id}">${m.provider_name} — ${m.display_name} (${m.status})</option>`;
    });

    const list = document.getElementById("providerList");
    list.innerHTML = "";
    providers.forEach(p => {
      list.innerHTML += `<li><span><b>${p.name}</b> [${p.provider_type}]</span><span>${p.base_url}</span></li>`;
    });
  } catch (e) {
    console.error("Sistem malumatlari yuklanmadi:", e);
  }
}

document.getElementById("chatForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const input = document.getElementById("userInput");
  const text = input.value.trim();
  if (!text) return;

  appendMessage("user", text);
  input.value = "";

  const modelId = document.getElementById("modelSelect").value;
  const badge = document.getElementById("activeModelBadge");
  badge.textContent = "Emal edilir...";

  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: text, model_id: modelId || null, history: chatHistory })
    });
    const data = await res.json();

    if (data.error) {
      appendMessage("assistant", `Xata: ${data.error}`);
      badge.textContent = "Xata bas verdi";
    } else {
      appendMessage("assistant", data.content);
      badge.textContent = `Aktiv: ${data.model_used}`;
      chatHistory.push({ role: "user", content: text }, { role: "assistant", content: data.content });
    }
  } catch (err) {
    appendMessage("assistant", `Sabaka xatasi: ${err.message}`);
  }
});

function appendMessage(role, text) {
  const box = document.getElementById("chatBox");
  const div = document.createElement("div");
  div.className = `msg ${role}`;
  div.textContent = text;
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
}

document.getElementById("providerForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const payload = {
    name: document.getElementById("provName").value,
    base_url: document.getElementById("provUrl").value,
    api_key: document.getElementById("provKey").value,
    provider_type: document.getElementById("provType").value,
    model_slug: document.getElementById("modelSlug").value
  };

  await fetch("/api/providers", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  e.target.reset();
  loadSystemData();
});

document.getElementById("runTtsBtn").addEventListener("click", async () => {
  const text = document.getElementById("ttsText").value.trim();
  const out = document.getElementById("studioResult");
  if (!text) return;

  out.textContent = "Sas generasiya olunur...";
  const res = await fetch("/api/studio", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type: "voice_tts", payload: { text } })
  });
  const data = await res.json();
  out.textContent = JSON.stringify(data, null, 2);
});

loadSystemData();
