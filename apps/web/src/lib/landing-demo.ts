import type { LearnerPreset } from "@/lib/rewriter-types";

/**
 * Real output: the built-in Biology sample run through the live pipeline
 * (Workers AI, llama-3.3-70b) on 2026-12-05, one run per preset. Trimmed to the first section, not edited.
 */
export type DemoPreset = Exclude<LearnerPreset, "custom">;

export const DEMO_ORIGINAL =
  "Photosynthesis is a complex biochemical process through which plants, algae, and certain bacteria convert light energy into chemical energy. In plants, this process occurs primarily within chloroplasts, specialized organelles containing the pigment chlorophyll. During the light-dependent reactions, chlorophyll absorbs solar radiation, and the energy captured is used to split water molecules, releasing oxygen as a byproduct. The resulting energy carriers then support the Calvin cycle, a series of reactions that incorporates carbon dioxide into organic molecules. These molecules can ultimately contribute to the production of glucose, which provides an energy source and building material for the plant. The rate of photosynthesis depends on several environmental factors, including light intensity, temperature, and the availability of carbon dioxide and water.";

export const DEMO_RUNS = {
  dyslexia: {
    level: "simple",
    language: "en",
    gradeBefore: 17.5,
    gradeAfter: 8.2,
    sentenceBefore: 20.4,
    sentenceAfter: 11.4,
    keyIdea: "Photosynthesis is a process that helps plants make food from light energy",
    chunks: [
      "Plants, algae, and certain bacteria use photosynthesis to make food.",
      "They use energy from light to make a type of sugar called glucose.",
      "Glucose is important for plants because it gives them energy and helps them grow.",
      "The process of photosynthesis happens in special parts of plant cells called chloroplasts.",
      "Chloroplasts have a pigment called chlorophyll that helps catch light energy.",
      "Light energy is used to split water molecules and release oxygen.",
      "The energy from light is then used to support the Calvin cycle, which incorporates carbon dioxide into organic molecules like glucose.",
    ],
    checkQuestion: {
      question:
        "What is the name of the series of reactions that incorporates carbon dioxide into organic molecules?",
      answer: "The Calvin cycle",
    },
    verification: [
      {
        question: "Where does photosynthesis primarily occur in plants?",
        originalAnswer: "Within chloroplasts",
        rewriteAnswer: "in special parts of plant cells called chloroplasts",
        status: "pass",
      },
      {
        question:
          "What is released as a byproduct when chlorophyll absorbs solar radiation and splits water molecules?",
        originalAnswer: "Oxygen",
        rewriteAnswer: "oxygen",
        status: "pass",
      },
      {
        question:
          "What is the name of the series of reactions that incorporates carbon dioxide into organic molecules?",
        originalAnswer: "The Calvin cycle",
        rewriteAnswer: "the Calvin cycle",
        status: "pass",
      },
    ],
    glossary: [
      {
        term: "photosynthesis",
        homeTerm: "photosynthesis",
        simpleEnglish: "the process by which plants make food from light energy",
      },
      {
        term: "chloroplasts",
        homeTerm: "chloroplasts",
        simpleEnglish: "special parts of plant cells where photosynthesis happens",
      },
      {
        term: "chlorophyll",
        homeTerm: "chlorophyll",
        simpleEnglish: "a pigment that helps catch light energy",
      },
      {
        term: "Calvin cycle",
        homeTerm: "Calvin cycle",
        simpleEnglish:
          "a series of reactions that incorporates carbon dioxide into organic molecules",
      },
    ],
  },
  adhd: {
    level: "simple",
    language: "en",
    gradeBefore: 17.5,
    gradeAfter: 6.6,
    sentenceBefore: 20.4,
    sentenceAfter: 10.2,
    keyIdea: "Photosynthesis is how plants make food from sunlight",
    chunks: [
      "Plants, algae, and some bacteria use sunlight to make food.",
      "They use special parts called chloroplasts that have a pigment called chlorophyll.",
      "Chlorophyll catches sunlight and helps split water into oxygen and energy.",
      "This happens mainly inside the chloroplasts.",
      "The energy helps make a type of sugar called glucose through a process called the Calvin cycle.",
      "The Calvin cycle uses carbon dioxide to make glucose.",
      "Glucose is food for the plant and helps it grow.",
      "The plant needs light, the right temperature, carbon dioxide, and water to make food through photosynthesis.",
    ],
    checkQuestion: {
      question: "What do plants need to make food through photosynthesis?",
      answer: "Light, the right temperature, carbon dioxide, and water",
    },
    verification: [
      {
        question: "Where does photosynthesis primarily occur in plants?",
        originalAnswer: "Within chloroplasts",
        rewriteAnswer: "inside the chloroplasts",
        status: "pass",
      },
      {
        question:
          "What is released as a byproduct when chlorophyll absorbs solar radiation and splits water molecules?",
        originalAnswer: "Oxygen",
        rewriteAnswer: "oxygen",
        status: "pass",
      },
      {
        question:
          "What is the name of the series of reactions that incorporates carbon dioxide into organic molecules during photosynthesis?",
        originalAnswer: "The Calvin cycle",
        rewriteAnswer: "The Calvin cycle",
        status: "pass",
      },
    ],
    glossary: [
      {
        term: "Photosynthesis",
        homeTerm: "Photosynthesis",
        simpleEnglish: "how plants make food from sunlight",
      },
      {
        term: "Chloroplasts",
        homeTerm: "Chloroplasts",
        simpleEnglish: "special parts in plant cells where photosynthesis happens",
      },
      {
        term: "Chlorophyll",
        homeTerm: "Chlorophyll",
        simpleEnglish: "a pigment that catches sunlight for photosynthesis",
      },
      {
        term: "Calvin cycle",
        homeTerm: "Calvin cycle",
        simpleEnglish: "a series of reactions that uses carbon dioxide to make glucose",
      },
    ],
  },
  esl: {
    level: "middle",
    language: "es",
    gradeBefore: 17.5,
    gradeAfter: 9.1,
    sentenceBefore: 20.4,
    sentenceAfter: 11.4,
    keyIdea:
      "Photosynthesis is a process where plants, algae, and certain bacteria turn light energy into chemical energy",
    chunks: [
      "Photosynthesis is how plants make energy from light.",
      "It happens in special parts of plant cells called chloroplasts.",
      "Chlorophyll helps catch the light energy.",
      "When chlorophyll catches the light, it splits water molecules and releases oxygen.",
      "The energy from light is then used in the Calvin cycle, which is a series of reactions that uses carbon dioxide to make organic molecules.",
      "These molecules help make glucose, which gives the plant energy and building material.",
      "The rate of photosynthesis depends on light intensity, temperature, and the availability of carbon dioxide and water.",
    ],
    checkQuestion: {
      question: "What do plants need to make glucose through photosynthesis?",
      answer: "Light intensity, temperature, carbon dioxide, and water.",
    },
    verification: [
      {
        question: "Where does photosynthesis primarily occur in plants?",
        originalAnswer: "Within chloroplasts",
        rewriteAnswer: "in special parts of plant cells called chloroplasts",
        status: "pass",
      },
      {
        question:
          "What is released as a byproduct when chlorophyll absorbs solar radiation and splits water molecules?",
        originalAnswer: "Oxygen",
        rewriteAnswer: "oxygen",
        status: "pass",
      },
      {
        question:
          "What is the name of the series of reactions that incorporates carbon dioxide into organic molecules?",
        originalAnswer: "The Calvin cycle",
        rewriteAnswer: "the Calvin cycle",
        status: "pass",
      },
    ],
    glossary: [
      {
        term: "Photosynthesis",
        homeTerm: "fotosíntesis",
        simpleEnglish: "The process of turning light energy into chemical energy.",
      },
      {
        term: "Chloroplasts",
        homeTerm: "cloroplastos",
        simpleEnglish: "Special parts of plant cells where photosynthesis happens.",
      },
      {
        term: "Chlorophyll",
        homeTerm: "clorofila",
        simpleEnglish: "The pigment that helps catch light energy.",
      },
      {
        term: "Calvin cycle",
        homeTerm: "ciclo de Calvin",
        simpleEnglish: "A series of reactions that uses carbon dioxide to make organic molecules.",
      },
    ],
  },
} as const satisfies Record<DemoPreset, unknown>;
