const porta = document.getElementById('porta');
const tanqueAgua = document.getElementById('aguaInterna');
const btnLigar = document.getElementById('btnLigar');
const btnDesligar = document.getElementById('btnDesligar');
const btnTempo = document.getElementById('btnTempo');
const btnCiclo1 = document.getElementById('btnCiclo1');
const btnCiclo2 = document.getElementById('btnCiclo2');
const tempoInputDiv = document.getElementById('tempoInput');
const tempoLavagemInput = document.getElementById('tempoLavagem');
const roupasDiv = document.getElementById('roupasNaMaquina');
const cestoSujas = document.getElementById('cesto-sujas');
const cestoLimpas = document.getElementById('cesto-limpas');

let portaAberta = false;
let ligado = false;
let cicloSelecionado = null;
let tempoLavagem = 5; // segundos padrão
let timerLavagem = null;

// Roupas dentro da máquina (armazenamos o texto/emoji)
const roupasNaMaquina = new Set();

// Abrir e fechar porta
porta.addEventListener('click', () => {
  if (ligado) return; // não pode abrir porta ligada
  portaAberta = !portaAberta;
  atualizarEstadoPorta();
});

// Atualiza visual da porta aberta/fechada
function atualizarEstadoPorta() {
  if (portaAberta) {
    porta.classList.add('aberta');
    porta.textContent = 'FECHAR';
    roupasDiv.style.display = 'flex'; // mostrar roupas dentro da máquina
  } else {
    porta.classList.remove('aberta');
    porta.textContent = 'ABRIR';
    roupasDiv.style.display = 'none'; // esconder roupas dentro da máquina
  }
}

// Função para atualizar barra de água (altura de 0 a 100%)
function atualizarNivelAgua() {
  const totalRoupas = roupasNaMaquina.size;
  const altura = Math.min(totalRoupas * 15, 100);
  tanqueAgua.style.height = altura + '%';
  if (altura > 0) {
    tanqueAgua.classList.add('cheia');
  } else {
    tanqueAgua.classList.remove('cheia');
  }
}

// Drag and Drop

// Permite arrastar roupas
document.querySelectorAll('.roupa').forEach(el => {
  el.addEventListener('dragstart', ev => {
    if (!portaAberta) ev.preventDefault(); // não pode arrastar se porta fechada
    else ev.dataTransfer.setData('text/plain', ev.target.textContent);
  });
});

// Porta aceita roupas sujas
porta.addEventListener('dragover', ev => {
  if (portaAberta) ev.preventDefault();
});

porta.addEventListener('drop', ev => {
  ev.preventDefault();
  if (!portaAberta) return;

  const roupaEmoji = ev.dataTransfer.getData('text/plain');
  if (!roupaEmoji) return;

  // Verifica se roupa está no cesto sujas
  const roupaOrigem = [...cestoSujas.children].find(el => el.textContent === roupaEmoji);
  if (roupaOrigem) {
    cestoSujas.removeChild(roupaOrigem);

    // Cria roupa nova para dentro da máquina (não removemos se já tiver)
    if (!roupasNaMaquina.has(roupaEmoji)) {
      const roupaNaMaquina = document.createElement('div');
      roupaNaMaquina.classList.add('roupa');
      roupaNaMaquina.textContent = roupaEmoji;
      roupaNaMaquina.draggable = true;

      roupaNaMaquina.addEventListener('dragstart', ev => {
        if (!portaAberta) ev.preventDefault();
        else ev.dataTransfer.setData('text/plain', ev.target.textContent);
      });

      roupasDiv.appendChild(roupaNaMaquina);
      roupasNaMaquina.add(roupaEmoji);

      atualizarNivelAgua();
    }
  }
});

// Permite soltar roupas limpas no cesto limpas
cestoLimpas.addEventListener('dragover', ev => {
  ev.preventDefault();
});

cestoLimpas.addEventListener('drop', ev => {
  ev.preventDefault();
  const roupaEmoji = ev.dataTransfer.getData('text/plain');
  if (!roupaEmoji) return;

  if (roupasNaMaquina.has(roupaEmoji)) {
    const roupaNaMaquina = [...roupasDiv.querySelectorAll('.roupa')].find(el => el.textContent === roupaEmoji);
    if (roupaNaMaquina) {
      roupasDiv.removeChild(roupaNaMaquina);
      roupasNaMaquina.delete(roupaEmoji);

      const roupaLimpa = document.createElement('div');
      roupaLimpa.classList.add('roupa');
      roupaLimpa.textContent = roupaEmoji;
      roupaLimpa.draggable = false;

      cestoLimpas.appendChild(roupaLimpa);
      atualizarNivelAgua();
    }
  }
});

// Botões liga/desliga
btnLigar.addEventListener('click', () => {
  if (ligado) return;
  if (roupasNaMaquina.size === 0) {
    alert('Por favor, coloque roupas sujas dentro da máquina antes de ligar.');
    return;
  }
  if (!cicloSelecionado) {
    alert('Selecione um ciclo antes de ligar.');
    return;
  }
  ligado = true;
  portaAberta = false;
  atualizarEstadoPorta();

  encherTanque(() => {
    iniciarLavagem();
  });
});

btnDesligar.addEventListener('click', () => {
  if (!ligado) return;
  desligarMaquina();
});

btnTempo.addEventListener('click', () => {
  tempoInputDiv.style.display = tempoInputDiv.style.display === 'none' ? 'block' : 'none';
});

tempoLavagemInput.addEventListener('change', () => {
  let val = parseInt(tempoLavagemInput.value);
  if (isNaN(val) || val < 1) val = 5;
  if (val > 60) val = 60;
  tempoLavagem = val;
  tempoLavagemInput.value = val;
});

btnCiclo1.addEventListener('click', () => {
  cicloSelecionado = 1;
  btnCiclo1.style.backgroundColor = '#0056b3';
  btnCiclo2.style.backgroundColor = '#007bff';
});
btnCiclo2.addEventListener('click', () => {
  cicloSelecionado = 2;
  btnCiclo2.style.backgroundColor = '#0056b3';
  btnCiclo1.style.backgroundColor = '#007bff';
});

function encherTanque(callback) {
  let totalRoupas = roupasNaMaquina.size;
  if (totalRoupas === 0) {
    tanqueAgua.style.height = '0%';
    tanqueAgua.classList.remove('cheia');
    if (callback) callback();
    return;
  }

  let nivelAtual = 0;
  const nivelMaximo = Math.min(totalRoupas * 15, 100);
  tanqueAgua.classList.add('cheia');

  const intervalo = setInterval(() => {
    nivelAtual += 3;
    if (nivelAtual >= nivelMaximo) {
      nivelAtual = nivelMaximo;
      tanqueAgua.style.height = nivelAtual + '%';
      clearInterval(intervalo);
      if (callback) callback();
    } else {
      tanqueAgua.style.height = nivelAtual + '%';
    }
  }, 100);
}

function iniciarLavagem() {
  btnLigar.disabled = true;
  btnCiclo1.disabled = true;
  btnCiclo2.disabled = true;
  btnTempo.disabled = true;

  let tempoRestante = tempoLavagem;
  porta.textContent = `Lavando... ${tempoRestante}s`;

  timerLavagem = setInterval(() => {
    tempoRestante--;
    porta.textContent = `Lavando... ${tempoRestante}s`;

    if (tempoRestante <= 0) {
      clearInterval(timerLavagem);
      porta.textContent = 'ABRIR';
      ligado = false;

      portaAberta = true;
      atualizarEstadoPorta();

      alert('Lavagem concluída! Agora pode retirar as roupas limpas.');

      btnLigar.disabled = false;
      btnCiclo1.disabled = false;
      btnCiclo2.disabled = false;
      btnTempo.disabled = false;

      tanqueAgua.style.height = '100%';
    }
  }, 1000);
}

function desligarMaquina() {
  if (timerLavagem) {
    clearInterval(timerLavagem);
    timerLavagem = null;
  }
  ligado = false;

  let nivelAtual = parseInt(tanqueAgua.style.height) || 0;

  const intervalo = setInterval(() => {
    nivelAtual -= 5;
    if (nivelAtual <= 0) {
      nivelAtual = 0;
      tanqueAgua.style.height = '0%';
      tanqueAgua.classList.remove('cheia');
      clearInterval(intervalo);
    } else {
      tanqueAgua.style.height = nivelAtual + '%';
    }
  }, 100);

  btnLigar.disabled = false;
  btnCiclo1.disabled = false;
  btnCiclo2.disabled = false;
  btnTempo.disabled = false;
  portaAberta = true;
  atualizarEstadoPorta();
}

// Inicializa estado visual
atualizarEstadoPorta();
atualizarNivelAgua();
