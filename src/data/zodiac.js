/* Zodíaco, elementos, qualidades e fases da lua — dados puros extraidos do src/main.js */
export const ZODIAC = {
    aries:   { name: 'Áries', emoji: '♈', element: 'fogo', planet: 'Marte', stone: 'Água-marinha', quality: 'cardinal', dates: '21/03 - 19/04' },
    touro:   { name: 'Touro', emoji: '♉', element: 'terra', planet: 'Vênus', stone: 'Esmeralda', quality: 'fixo', dates: '20/04 - 20/05' },
    gemeos:  { name: 'Gêmeos', emoji: '♊', element: 'ar', planet: 'Mercúrio', stone: 'Ágata', quality: 'mutável', dates: '21/05 - 20/06' },
    cancer:  { name: 'Câncer', emoji: '♋', element: 'água', planet: 'Lua', stone: 'Pérola', quality: 'cardinal', dates: '21/06 - 22/07' },
    leao:    { name: 'Leão', emoji: '♌', element: 'fogo', planet: 'Sol', stone: 'Rubi', quality: 'fixo', dates: '23/07 - 22/08' },
    virgem:  { name: 'Virgem', emoji: '♍', element: 'terra', planet: 'Mercúrio', stone: 'Ágata', quality: 'mutável', dates: '23/08 - 22/09' },
    libra:   { name: 'Libra', emoji: '♎', element: 'ar', planet: 'Vênus', stone: 'Ópala', quality: 'cardinal', dates: '23/09 - 22/10' },
    escorpiao: { name: 'Escorpião', emoji: '♏', element: 'água', planet: 'Plutão', stone: 'Turmalina', quality: 'fixo', dates: '23/10 - 21/11' },
    sagitario: { name: 'Sagitário', emoji: '♐', element: 'fogo', planet: 'Júpiter', stone: 'Topázio', quality: 'mutável', dates: '22/11 - 21/12' },
    capricornio: { name: 'Capricórnio', emoji: '♑', element: 'terra', planet: 'Saturno', stone: 'Ônix', quality: 'cardinal', dates: '22/12 - 19/01' },
    aquario: { name: 'Aquário', emoji: '♒', element: 'ar', planet: 'Urano', stone: 'Ametista', quality: 'fixo', dates: '20/01 - 18/02' },
    peixes:  { name: 'Peixes', emoji: '♓', element: 'água', planet: 'Netuno', stone: 'Água-marinha', quality: 'mutável', dates: '19/02 - 20/03' }
  };

export const ELEMENT_LABELS = {
    fogo: 'Fogo',
    terra: 'Terra',
    ar: 'Ar',
    agua: 'Água'
  };

export const QUALITY_LABELS = {
    cardinal: 'Cardinal',
    fixo: 'Fixo',
    mutável: 'Mutável'
  };

export const MOON_PHASES = [
    { name: 'Lua Nova', emoji: '🌑', meaning: 'Momento de plantar sementes, começar ciclos e definir intenções.' },
    { name: 'Lua Crescente', emoji: '🌒', meaning: 'Fase de ação, crescimento e construção do que foi semeado.' },
    { name: 'Lua Cheia', emoji: '🌕', meaning: 'Momento de colher, celebrar, iluminar e encerrar ciclos.' },
    { name: 'Lua Minguante', emoji: '🌗', meaning: 'Fase de liberação, limpeza, descanso e preparo para recomeçar.' }
  ];
