import { KOREAN_COMMANDS, KOREAN_NUMBERS, TAEKWONDO_TENETS } from "./study-foundations";
import type { StudyQuizQuestion } from "./study-catalog";

export const KUKKIWON_CHANNEL = "https://www.youtube.com/@kukkiwonpr";

const poomsaeVideos: Readonly<Record<string, string>> = {
  "Taegeuk Il Jang": "WhkjRruCBTo",
  "Taegeuk Ee Jang": "tGlrUplKHh8",
  "Taegeuk Sam Jang": "ksSqKt0UkWo",
  "Taegeuk Sa Jang": "Lt917gacJho",
  "Taegeuk Oh Jang": "4VPFBUq0v2M",
  "Taegeuk Yuk Jang": "8jn9LlpXzcM",
  "Taegeuk Chil Jang": "aI5uxpSO1cc",
  "Taegeuk Pal Jang": "djVVT-fnZkw",
  Koryo: "mGa60JDtWmg",
};

export function poomsaeVideoUrl(form: string) {
  const id = poomsaeVideos[form.trim()];
  return typeof id === "string" ? `https://www.youtube.com/watch?v=${id}` : null;
}

/** Somente os vídeos curados do catálogo podem ser incorporados. */
export function poomsaeEmbedUrl(form: string) {
  const id = poomsaeVideos[form.trim()];
  return typeof id === "string" && /^[a-zA-Z0-9_-]{11}$/.test(id)
    ? `https://www.youtube-nocookie.com/embed/${id}?rel=0`
    : null;
}

export const DOJANG_ETIQUETTE = [
  { title: "Ao entrar e sair", detail: "Cumprimente as bandeiras e o professor ao entrar e sair do tatame." },
  { title: "Antes do treino", detail: "Use o dobok limpo e a faixa bem amarrada. Mantenha as unhas aparadas." },
  { title: "Durante a aula", detail: "Retire acessórios antes de treinar e preste atenção às instruções do professor." },
] as const;

export const FOUNDATIONS_QUIZ: readonly StudyQuizQuestion[] = [
  {
    id: "fundamentos-preparo",
    question: "Qual comando indica a posição de preparo?",
    options: ["Baro", "Geuman", "Joonbi", "Shieo"],
    correctIndex: 2,
    explanation: `Joonbi significa “${KOREAN_COMMANDS[2].meaning}”.`,
  },
  {
    id: "fundamentos-retorno",
    question: "O que o professor está pedindo ao dizer Baro?",
    options: ["Voltar à posição inicial", "Fazer meia-volta", "Começar", "Descansar"],
    correctIndex: 0,
    explanation: `Baro significa “${KOREAN_COMMANDS[5].meaning}”.`,
  },
  {
    id: "fundamentos-contagem",
    question: "Como se conta até três em coreano?",
    options: ["Dul, Set, Net", "Hana, Net, Set", "Set, Dul, Hana", "Hana, Dul, Set"],
    correctIndex: 3,
    explanation: KOREAN_NUMBERS.slice(0, 3).map(({ number, term }) => `${number} · ${term}`).join(" • "),
  },
  {
    id: "fundamentos-perseveranca",
    question: "Qual princípio aparece quando você continua praticando com paciência diante de uma dificuldade?",
    options: ["Integridade", "Perseverança", "Cortesia", "Autocontrole"],
    correctIndex: 1,
    explanation: TAEKWONDO_TENETS[2].description,
  },
  {
    id: "fundamentos-autocontrole",
    question: "Qual princípio ajuda a controlar a força e as emoções durante o treino?",
    options: ["Cortesia", "Espírito Indomável", "Autocontrole", "Integridade"],
    correctIndex: 2,
    explanation: TAEKWONDO_TENETS[3].description,
  },
  {
    id: "fundamentos-acessorios",
    question: "O que fazer com relógios, pulseiras e brincos antes do treino?",
    options: ["Cobrir com a manga", "Tirar apenas durante o exame", "Esperar o fim da aula", "Retirar antes de treinar"],
    correctIndex: 3,
    explanation: DOJANG_ETIQUETTE[2].detail,
  },
  {
    id: "fundamentos-saudacao",
    question: "Qual é o significado de Kyeongnye?",
    options: ["Saudação", "Meia-volta", "Uniforme", "Sentido"],
    correctIndex: 0,
    explanation: `Kyeongnye significa “${KOREAN_COMMANDS[1].meaning}”.`,
  },
  {
    id: "fundamentos-espirito",
    question: "Qual princípio está ligado à coragem de defender seus valores?",
    options: ["Perseverança", "Espírito Indomável", "Autocontrole", "Cortesia"],
    correctIndex: 1,
    explanation: TAEKWONDO_TENETS[4].description,
  },
];
