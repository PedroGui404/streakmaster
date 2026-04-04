/**
 * Posts fictícios para o feed da Comunidade (mesmas categorias que a IA pode atribuir).
 */

export type MockCommunityPost = {
  id: string;
  authorName: string;
  avatarUrl: string;
  category: string;
  body: string;
  /** Para ordenar no feed (mais recente primeiro). */
  sortTime: number;
  initialLikes: number;
};

export const MOCK_COMMUNITY_POSTS: MockCommunityPost[] = [
  {
    id: "mock-1",
    authorName: "Marina Costa",
    avatarUrl: "https://i.pravatar.cc/150?img=5",
    category: "Leitura",
    body: "Terminei o capítulo 8 hoje. Estou a manter 25 min todas as noites — finalmente virou rotina.",
    sortTime: Date.now() - 1000 * 60 * 45,
    initialLikes: 24,
  },
  {
    id: "mock-2",
    authorName: "Ricardo Alves",
    avatarUrl: "https://i.pravatar.cc/150?img=12",
    category: "Saúde",
    body: "7º dia seguido a beber 2L de água. Pequenas vitórias importam.",
    sortTime: Date.now() - 1000 * 60 * 120,
    initialLikes: 56,
  },
  {
    id: "mock-3",
    authorName: "Ana Beatriz",
    avatarUrl: "https://i.pravatar.cc/150?img=9",
    category: "Estudos",
    body: "Concluí o módulo de revisão. Amanhã começo simulados. Vamos nessa!",
    sortTime: Date.now() - 1000 * 60 * 60 * 5,
    initialLikes: 18,
  },
  {
    id: "mock-4",
    authorName: "Felipe Mendes",
    avatarUrl: "https://i.pravatar.cc/150?img=15",
    category: "Esporte",
    body: "Corrida leve 5km antes do trabalho. Céu cinzento mas o corpo agradeceu.",
    sortTime: Date.now() - 1000 * 60 * 60 * 8,
    initialLikes: 91,
  },
  {
    id: "mock-5",
    authorName: "Juliana Rocha",
    avatarUrl: "https://i.pravatar.cc/150?img=20",
    category: "Finanças",
    body: "Fechei o planejamento semanal e não gastei fora do orçamento. Sensação boa demais.",
    sortTime: Date.now() - 1000 * 60 * 60 * 14,
    initialLikes: 33,
  },
  {
    id: "mock-6",
    authorName: "Lucas Ferreira",
    avatarUrl: "https://i.pravatar.cc/150?img=33",
    category: "Leitura",
    body: "Audiobook no trajeto: 40 páginas equivalentes hoje. Multitarefa que funciona.",
    sortTime: Date.now() - 1000 * 60 * 60 * 20,
    initialLikes: 12,
  },
  {
    id: "mock-7",
    authorName: "Camila Duarte",
    avatarUrl: "https://i.pravatar.cc/150?img=47",
    category: "Saúde",
    body: "Meditação 10 min + alongamento. Dia caótico mas mantive o hábito.",
    sortTime: Date.now() - 1000 * 60 * 60 * 26,
    initialLikes: 67,
  },
  {
    id: "mock-8",
    authorName: "Pedro Henrique",
    avatarUrl: "https://i.pravatar.cc/150?img=52",
    category: "Estudos",
    body: "3h focadas com técnica Pomodoro. Prova daqui a duas semanas — estou no ritmo.",
    sortTime: Date.now() - 1000 * 60 * 60 * 36,
    initialLikes: 41,
  },
  {
    id: "mock-9",
    authorName: "Larissa Nunes",
    avatarUrl: "https://i.pravatar.cc/150?img=38",
    category: "Geral",
    body: "Primeira semana completa de check-ins. Obrigada pela energia da comunidade!",
    sortTime: Date.now() - 1000 * 60 * 60 * 48,
    initialLikes: 88,
  },
];
