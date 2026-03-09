if (document.getElementById('qs-overlay')) {
  // already injected
} else {

  const overlay = document.createElement('div');
  overlay.id = 'qs-overlay';
  overlay.innerHTML = `
  <div id="qs-header">
    <span id="qs-title">⚡ QuizSolver</span>
    <button id="qs-close">✕</button>
  </div>
  <div id="qs-body">
    <div id="qs-hint">Selecione o texto da questão</div>
    <div id="qs-loading" style="display:none">
      <div class="qs-spinner"></div>
      <span>Analisando...</span>
    </div>
    <div id="qs-result" style="display:none">
      <div id="qs-answer-box"></div>
      <div id="qs-reason"></div>
      <button id="qs-copy-btn">📋 Copiar resposta</button>
    </div>
    <div id="qs-error" style="display:none"></div>
  </div>
`;
  document.body.appendChild(overlay);

  const triggerBtn = document.createElement('button');
  triggerBtn.id = 'qs-trigger';
  triggerBtn.textContent = '⚡ Resolver';
  document.body.appendChild(triggerBtn);

  document.getElementById('qs-close').addEventListener('click', () => {
    overlay.classList.remove('qs-visible');
  });
  document.getElementById('qs-copy-btn').addEventListener('click', () => {
    const answer = document.getElementById('qs-answer-box').textContent;
    navigator.clipboard.writeText(answer).then(() => {
      const btn = document.getElementById('qs-copy-btn');
      btn.textContent = '✅ Copiado!';
      setTimeout(() => { btn.textContent = '📋 Copiar resposta'; }, 2000);
    });
  });

  let isDragging = false, startX, startY, startRight, startBottom;
  document.getElementById('qs-header').addEventListener('mousedown', (e) => {
    if (e.target.id === 'qs-close') return;
    isDragging = true;
    startX = e.clientX; startY = e.clientY;
    const rect = overlay.getBoundingClientRect();
    startRight = window.innerWidth - rect.right;
    startBottom = window.innerHeight - rect.bottom;
    e.preventDefault();
  });
  document.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    overlay.style.right = Math.max(0, startRight + (startX - e.clientX)) + 'px';
    overlay.style.bottom = Math.max(0, startBottom + (startY - e.clientY)) + 'px';
  });
  document.addEventListener('mouseup', () => { isDragging = false; });

  function showLoading() {
    overlay.classList.add('qs-visible');
    document.getElementById('qs-hint').style.display = 'none';
    document.getElementById('qs-loading').style.display = 'flex';
    document.getElementById('qs-result').style.display = 'none';
    document.getElementById('qs-error').style.display = 'none';
  }
  function showResult(answer, reason) {
    document.getElementById('qs-loading').style.display = 'none';
    document.getElementById('qs-answer-box').textContent = answer;
    document.getElementById('qs-reason').textContent = reason || '';
    document.getElementById('qs-result').style.display = 'block';
  }
  function showError(error) {
    document.getElementById('qs-loading').style.display = 'none';
    document.getElementById('qs-error').textContent = '❌ ' + error;
    document.getElementById('qs-error').style.display = 'block';
  }

  async function solve(text) {
    showLoading();
    const apiKey = window.__QS_API_KEY__;
    if (!apiKey) {
      showError('Abra o popup da extensão (ícone ⚡) e salve sua API key do Groq.');
      return;
    }
    try {
      const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer " + apiKey
        },
        body: JSON.stringify({
          model: "llama-3.1-8b-instant",
          max_tokens: 300,
          messages: [
            {
              role: "system",
              content: `Você resolve questões de prova de forma direta e concisa.
Responda SEMPRE neste formato:
RESPOSTA: [resposta direta — ex: "B) Brasília" ou "Verdadeiro"]
MOTIVO: [explicação em 1-2 frases curtas]`
            },
            { role: "user", content: text }
          ]
        })
      });
      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.error?.message || `Erro HTTP ${response.status}`);
      }
      const data = await response.json();
      const raw = data.choices[0].message.content;
      const answerMatch = raw.match(/RESPOSTA:\s*(.+?)(?=\nMOTIVO:|$)/s);
      const reasonMatch = raw.match(/MOTIVO:\s*(.+)/s);
      showResult(
        answerMatch ? answerMatch[1].trim() : raw.split('\n')[0],
        reasonMatch ? reasonMatch[1].trim() : ''
      );
    } catch (e) {
      showError(e.message || 'Erro desconhecido');
    }
  }

  let lastSelectedText = '';
  document.addEventListener('mouseup', (e) => {
    if (e.target.closest('#qs-overlay') || e.target.id === 'qs-trigger') return;
    setTimeout(() => {
      const sel = window.getSelection();
      const selected = sel ? sel.toString().trim() : '';
      if (selected.length > 10) {
        lastSelectedText = selected;
        const range = sel.getRangeAt(0);
        const rect = range.getBoundingClientRect();
        triggerBtn.style.top = (rect.bottom + window.scrollY + 8) + 'px';
        triggerBtn.style.left = Math.max(0, rect.left + window.scrollX + rect.width / 2 - 50) + 'px';
        triggerBtn.style.display = 'block';
      } else {
        triggerBtn.style.display = 'none';
      }
    }, 10);
  });
  document.addEventListener('mousedown', (e) => {
    if (e.target.id !== 'qs-trigger') triggerBtn.style.display = 'none';
  });
  triggerBtn.addEventListener('click', () => {
    triggerBtn.style.display = 'none';
    if (lastSelectedText) solve(lastSelectedText);
  });
  document.addEventListener('keydown', (e) => {
    if (e.altKey && e.code === 'KeyS') {
      e.preventDefault();
      const selected = (window.getSelection()?.toString().trim()) || lastSelectedText;
      if (selected) solve(selected);
      else overlay.classList.add('qs-visible');
    }
  });

} // end guard
