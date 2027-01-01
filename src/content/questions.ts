export interface Question {
  question: string;
  answer: string;
}

const COST: Question = {
  question: "¿Cuánto cuestan?",
  answer: "Escríbenos por WhatsApp y un asesor te envía la información vigente de la unidad que te interesa.",
};

const DELIVERY: Question = {
  question: "¿Cuándo los entregan?",
  answer: "Un asesor te confirma la fecha oficial de entrega y te cuenta cómo va el proyecto.",
};

const COMMON_AREAS: Question = {
  question: "¿Qué zonas comunes tiene el edificio?",
  answer:
    "Lobby y recepción, ascensor, salón social, terraza BBQ y zona de jacuzzi en el último nivel, con vista panorámica de Sincelejo.",
};

export const familyQuestions: readonly Question[] = [
  COST,
  {
    question: "¿Tienen parqueadero?",
    answer: "El edificio tiene parqueadero privado. Un asesor te explica cómo funciona para los apartamentos.",
  },
  COMMON_AREAS,
  DELIVERY,
];

export const studioQuestions: readonly Question[] = [
  COST,
  {
    question: "¿Tienen parqueadero?",
    answer: "No. Ninguno de los tres tipos incluye parqueadero. Si lo necesitas, cuéntaselo a un asesor.",
  },
  COMMON_AREAS,
  DELIVERY,
];
