// Dados do jogo
const tecnologias = {
    linguagens: [
        'Python', 'JavaScript', 'Java', 'C++', 'PHP', 'Ruby', 'Swift', 'Go', 'Rust',
        'TypeScript', 'Kotlin', 'C#', 'Scala', 'R', 'COBOL'
    ],
    frameworks: [
        'React', 'Angular', 'Vue.js', 'Django', 'Flask', 'Spring', 'Laravel',
        'Express.js', 'Next.js', 'Bootstrap', 'TailwindCSS', 'jQuery', 'Ruby on Rails',
        'FastAPI', 'Symfony'
    ],
    relacional: [
        'MySQL', 'PostgreSQL', 'Oracle', 'SQL Server', 'MariaDB', 'SQLite',
        'IBM Db2', 'Amazon Aurora', 'Teradata', 'SAP HANA'
    ],
    naorelacional: [
        'MongoDB', 'Redis', 'Cassandra', 'Neo4j', 'CouchDB', 'Firebase',
        'DynamoDB', 'Elasticsearch', 'HBase', 'Couchbase'
    ]
};

let pontuacao = 100;
let tecnologiasRestantes = 0;
let _itemIdCounter = 0;
// WebAudio fallback in case audio files can't be played
const _AudioCtx = window.AudioContext || window.webkitAudioContext;
let _audioCtx = null;

function iniciarJogo() {
    // Reset do jogo
    pontuacao = 100;
    document.getElementById('points').textContent = pontuacao;
    document.querySelector('.game-area').style.display = 'block';
    // initialize audio context on user action (some browsers require gesture)
    try {
        if (_AudioCtx && !_audioCtx) _audioCtx = new _AudioCtx();
    } catch (e) {
        _audioCtx = null;
    }
    
    const nivel = document.getElementById('difficulty').value;
    const itemsContainer = document.getElementById('items');
    itemsContainer.innerHTML = '';
    // reset id counter so ids start fresh each game
    _itemIdCounter = 0;
    // remove any items that remained inside categories from a previous game
    document.querySelectorAll('.category').forEach(cat => {
        Array.from(cat.querySelectorAll('.item')).forEach(el => el.remove());
    });

    // Seleciona items baseado no nível
    const items = selecionarItensPorNivel(nivel);
    tecnologiasRestantes = items.length;

    // Embaralha os items
    items.sort(() => Math.random() - 0.5);

    // Cria os elementos draggable
    items.forEach(item => {
        const div = document.createElement('div');
        div.className = 'item';
        div.draggable = true;
        div.textContent = item.nome;
        div.dataset.categoria = item.categoria;
        div.id = 'item-' + (_itemIdCounter++);
        div.addEventListener('dragstart', drag);
        itemsContainer.appendChild(div);
    });
}

function selecionarItensPorNivel(nivel) {
    let quantidadeItens;
    switch(nivel) {
        case 'facil':
            quantidadeItens = 12;
            break;
        case 'medio':
            quantidadeItens = 20;
            break;
        case 'dificil':
            quantidadeItens = 28;
            break;
        default:
            quantidadeItens = 12;
    }

    let items = [];
    for (let categoria in tecnologias) {
        const tecsDaCategoria = tecnologias[categoria].map(nome => ({
            nome,
            categoria
        }));
        items = items.concat(tecsDaCategoria);
    }

    // Embaralha e seleciona a quantidade correta de itens
    return items.sort(() => Math.random() - 0.5).slice(0, quantidadeItens);
}

function allowDrop(ev) {
    ev.preventDefault();
}

function drag(ev) {
    // transfer the element id so we can reliably find it on drop
    ev.dataTransfer.setData("text", ev.target.id);
}

function drop(ev) {
    ev.preventDefault();
    const itemId = ev.dataTransfer.getData("text");
    const item = document.getElementById(itemId);
    if (!item) return;
    const itemCategoria = item.dataset.categoria;
    const target = ev.target.closest('.category');
    const targetCategoria = target.dataset.category;

    // remove previous placement classes so we can set the new one
    item.classList.remove('placed-correct', 'placed-wrong');

    if (itemCategoria === targetCategoria) {
        // Acerto: deixa o item dentro do quadro, verde e travado (não arrastável)
        playSound('correctSound');
        mostrarFeedbackVisual(target, true);
        item.classList.add('placed-correct');
        item.draggable = false;
        // append into the category so it stays there
        target.appendChild(item);
        tecnologiasRestantes--;
        verificarFimDeJogo();
    } else {
        // Erro: mostra feedback na categoria, toca som, desconta pontos e retorna o item à lista
        playSound('wrongSound');
        mostrarFeedbackVisual(target, false);
        item.classList.add('placed-wrong');
        item.draggable = true;
        // mostrar temporariamente no target para visual feedback
        target.appendChild(item);
        pontuacao = Math.max(0, pontuacao - 5);
        document.getElementById('points').textContent = pontuacao;

        // depois de um curto tempo, remove o destaque e devolve o item para o container principal
        setTimeout(() => {
            item.classList.remove('placed-wrong');
            const itemsContainer = document.getElementById('items');
            if (itemsContainer) itemsContainer.appendChild(item);
        }, 600);
    }
}

function playSound(soundId) {
    // try to play <audio> element first
    const soundEl = document.getElementById(soundId);
    if (soundEl && typeof soundEl.play === 'function') {
        try {
            soundEl.currentTime = 0;
            const p = soundEl.play();
            if (p && p.catch) p.catch(() => playTone(soundId));
            return;
        } catch (e) {
            // fallback to tone
            playTone(soundId);
            return;
        }
    }
    // fallback: generate a short tone with WebAudio
    playTone(soundId);
}

function playTone(soundId) {
    if (!_AudioCtx) return; // no webaudio support
    try {
        if (!_audioCtx) _audioCtx = new _AudioCtx();
        // resume context if suspended
        if (_audioCtx.state === 'suspended' && typeof _audioCtx.resume === 'function') {
            _audioCtx.resume();
        }
        const now = _audioCtx.currentTime;
        const osc = _audioCtx.createOscillator();
        const gain = _audioCtx.createGain();

        if (soundId === 'correctSound') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(880, now);
            gain.gain.setValueAtTime(0.06, now);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
            osc.connect(gain);
            gain.connect(_audioCtx.destination);
            osc.start(now);
            osc.stop(now + 0.28);
        } else {
            // wrong sound: short lower square buzz
            osc.type = 'square';
            osc.frequency.setValueAtTime(220, now);
            gain.gain.setValueAtTime(0.08, now);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
            osc.connect(gain);
            gain.connect(_audioCtx.destination);
            osc.start(now);
            osc.stop(now + 0.32);
        }
    } catch (e) {
        // final fallback: do nothing
        return;
    }
}

function mostrarFeedbackVisual(element, isCorrect) {
    element.classList.add(isCorrect ? 'correct' : 'wrong');
    setTimeout(() => {
        element.classList.remove('correct', 'wrong');
    }, 500);
}

function verificarFimDeJogo() {
    if (tecnologiasRestantes === 0) {
        Swal.fire({
            title: 'Parabéns!',
            text: `Você completou o desafio com ${pontuacao} pontos!`,
            icon: 'success',
            confirmButtonText: 'Jogar Novamente'
        }).then((result) => {
            if (result.isConfirmed) {
                iniciarJogo();
            }
        });
    }
}