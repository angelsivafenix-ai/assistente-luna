/* DESAFIO DA SEMANA — dados puros. Um desafio gira por semana ISO
   (indice = semanaISO % total). tipo: 'manual' (a pessoa marca o dia)
   ou automatico: 'gratidao' | 'checkin' | 'habito' | 'tarefa' (a Luna
   conta pelos registros ja existentes). Mesma ordem/ids em todos os
   idiomas para a rotacao ser identica independente do idioma. */
export const CHALLENGES = {
  pt: [
    { id: 'gratidao', icone: '🙏', tipo: 'gratidao', titulo: 'Gratidão em série', descricao: 'Registre ao menos uma gratidão por dia. A Luna conta por você.' },
    { id: 'checkin', icone: '🫶', tipo: 'checkin', titulo: 'Ouça seu humor', descricao: 'Faça o check-in de humor todos os dias da semana.' },
    { id: 'habito', icone: '📅', tipo: 'habito', titulo: 'Um passo por dia', descricao: 'Conclua ao menos um hábito todos os dias.' },
    { id: 'tarefa', icone: '✅', tipo: 'tarefa', titulo: 'Pequena vitória', descricao: 'Conclua ao menos uma tarefa todos os dias.' },
    { id: 'caminhada', icone: '🚶', tipo: 'manual', titulo: 'Caminho do dia', descricao: 'Caminhe 10 minutos e marque cada dia cumprido.' },
    { id: 'agua', icone: '💧', tipo: 'manual', titulo: 'Hidratação', descricao: 'Beba 6 copos de água e marque cada dia cumprido.' },
    { id: 'leitura', icone: '📖', tipo: 'manual', titulo: 'Dez páginas', descricao: 'Leia 10 páginas de um livro e marque cada dia.' },
    { id: 'desligar', icone: '🌙', tipo: 'manual', titulo: 'Pôr do sol digital', descricao: 'Desligue as telas uma hora antes de dormir e marque o dia.' }
  ],
  en: [
    { id: 'gratidao', icone: '🙏', tipo: 'gratidao', titulo: 'Gratitude streak', descricao: 'Log at least one gratitude every day. Luna counts for you.' },
    { id: 'checkin', icone: '🫶', tipo: 'checkin', titulo: 'Listen to your mood', descricao: 'Do your mood check-in every day of the week.' },
    { id: 'habito', icone: '📅', tipo: 'habito', titulo: 'One step a day', descricao: 'Complete at least one habit every day.' },
    { id: 'tarefa', icone: '✅', tipo: 'tarefa', titulo: 'Small win', descricao: 'Complete at least one task every day.' },
    { id: 'caminhada', icone: '🚶', tipo: 'manual', titulo: 'Daily walk', descricao: 'Walk for 10 minutes and mark each day done.' },
    { id: 'agua', icone: '💧', tipo: 'manual', titulo: 'Hydration', descricao: 'Drink 6 glasses of water and mark each day done.' },
    { id: 'leitura', icone: '📖', tipo: 'manual', titulo: 'Ten pages', descricao: 'Read 10 pages of a book and mark each day.' },
    { id: 'desligar', icone: '🌙', tipo: 'manual', titulo: 'Digital sunset', descricao: 'Screens off one hour before bed and mark the day.' }
  ],
  es: [
    { id: 'gratidao', icone: '🙏', tipo: 'gratidao', titulo: 'Gratitud en serie', descricao: 'Registra al menos una gratitud por día. Luna cuenta por ti.' },
    { id: 'checkin', icone: '🫶', tipo: 'checkin', titulo: 'Escucha tu humor', descricao: 'Haz el check-in de humor todos los días de la semana.' },
    { id: 'habito', icone: '📅', tipo: 'habito', titulo: 'Un paso al día', descricao: 'Completa al menos un hábito todos los días.' },
    { id: 'tarefa', icone: '✅', tipo: 'tarefa', titulo: 'Pequeña victoria', descricao: 'Completa al menos una tarea todos los días.' },
    { id: 'caminhada', icone: '🚶', tipo: 'manual', titulo: 'Camino del día', descricao: 'Camina 10 minutos y marca cada día cumplido.' },
    { id: 'agua', icone: '💧', tipo: 'manual', titulo: 'Hidratación', descricao: 'Bebe 6 vasos de agua y marca cada día cumplido.' },
    { id: 'leitura', icone: '📖', tipo: 'manual', titulo: 'Diez páginas', descricao: 'Lee 10 páginas de un libro y marca cada día.' },
    { id: 'desligar', icone: '🌙', tipo: 'manual', titulo: 'Atardecer digital', descricao: 'Apaga las pantallas una hora antes de dormir y marca el día.' }
  ]
};

// Meta do desafio: dias concluidos na semana (de 7) para celebrar.
export const CHALLENGE_TARGET = 5;