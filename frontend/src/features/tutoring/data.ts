import type { LearningStep } from './types';

/* ─── Demo learning path (static until progress API exists) ── */

export const DEMO_LEARNING_PATH: LearningStep[] = [
  {
    id: 'step-1',
    label: 'Introduction to Primes',
    status: 'completed',
    detail: 'Completed yesterday',
  },
  { id: 'step-2', label: 'Prime Factorization', status: 'active', detail: 'Active Session' },
  { id: 'step-3', label: 'Least Common Multiple', status: 'locked', detail: 'Locked' },
  { id: 'step-4', label: 'Greatest Common Divisor', status: 'locked', detail: 'Locked' },
];

export const DEMO_MASTERY = {
  percentage: 75,
  strandLabel: 'Numbers',
  completedSteps: 3,
  totalSteps: 4,
};
export interface SubjectWelcome {
  tagline: string;
  description: string;
  tip: string;
  suggestions: { icon: string; label: string; prompt: string }[];
}

export const SUBJECT_WELCOMES: Record<string, SubjectWelcome> = {
  mathematics: {
    tagline: 'Numbers tell stories. Let\u2019s decode them together.',
    description:
      'From arithmetic to algebra, geometry to data handling \u2014 your AI maths companion is ready. Think of this as a study partner who never gets tired of explaining.',
    tip: 'Pick a specific topic from the sidebar for focused, step-by-step tutoring.',
    suggestions: [
      {
        icon: 'function',
        label: 'Explain a concept',
        prompt: 'Can you explain how fractions work with real-world examples?',
      },
      {
        icon: 'stylus_note',
        label: 'Solve step by step',
        prompt: 'Walk me through solving a word problem step by step',
      },
      {
        icon: 'quiz',
        label: 'Test my knowledge',
        prompt: 'Give me 5 quick questions to test what I know in Mathematics',
      },
    ],
  },
  integrated_science: {
    tagline: 'Every \u201cwhy?\u201d leads to a discovery.',
    description:
      'Explore the natural world through experiments, observations, and curiosity. Ask about any science topic \u2014 from living things to forces and energy.',
    tip: 'Browse the topic tree on the left to dive into a specific science strand.',
    suggestions: [
      {
        icon: 'biotech',
        label: 'Explore a topic',
        prompt: 'Explain how the human digestive system works in simple terms',
      },
      {
        icon: 'experiment',
        label: 'Design an experiment',
        prompt: 'Help me design a simple experiment I can try at home',
      },
      {
        icon: 'quiz',
        label: 'Quick quiz',
        prompt: 'Quiz me on basic science concepts for my grade level',
      },
    ],
  },
  english: {
    tagline: 'Words are tools of power. Let\u2019s sharpen yours.',
    description:
      'Build your reading comprehension, writing skills, grammar, and vocabulary. Whether it\u2019s an essay, a poem, or everyday communication \u2014 let\u2019s grow together.',
    tip: 'Select a strand from the sidebar for grammar, comprehension, or writing focus.',
    suggestions: [
      {
        icon: 'edit_note',
        label: 'Review my writing',
        prompt: 'Help me improve this paragraph I wrote for my essay',
      },
      {
        icon: 'dictionary',
        label: 'Grammar help',
        prompt: 'Explain the difference between active and passive voice with examples',
      },
      {
        icon: 'auto_stories',
        label: 'Reading skills',
        prompt: 'Give me a short passage and ask me comprehension questions',
      },
    ],
  },
  kiswahili: {
    tagline: 'Lugha yetu, utamaduni wetu \u2014 tuanze safari.',
    description:
      'Jifunze Kiswahili kwa njia ya kisasa. Sarufi, msamiati, ufahamu wa kusoma na kuandika \u2014 yote hapa. Our language, our heritage \u2014 let\u2019s begin.',
    tip: 'Chagua mada maalum kutoka kwa menyu ya kushoto kwa masomo ya kina.',
    suggestions: [
      {
        icon: 'translate',
        label: 'Sarufi (Grammar)',
        prompt: 'Nifundishe kuhusu ngeli za Kiswahili kwa mifano rahisi',
      },
      {
        icon: 'menu_book',
        label: 'Ufahamu',
        prompt: 'Nipe kifungu cha kusoma na maswali ya ufahamu',
      },
      {
        icon: 'edit_note',
        label: 'Insha (Essay)',
        prompt: 'Nisaidie kuandika insha kuhusu mazingira',
      },
    ],
  },
  social_studies: {
    tagline: 'Understanding our world starts with understanding its people.',
    description:
      'Explore history, geography, governance, and culture. From Kenya to the globe \u2014 connect the dots between past, present, and future.',
    tip: 'Choose a strand from the sidebar to focus on history, geography, or civics.',
    suggestions: [
      {
        icon: 'public',
        label: 'Geography',
        prompt: 'Tell me about the major physical features of Kenya',
      },
      {
        icon: 'gavel',
        label: 'Governance',
        prompt: 'Explain how the Kenyan government is structured',
      },
      {
        icon: 'history',
        label: 'History',
        prompt: "What are the key events in Kenya's path to independence?",
      },
    ],
  },
  agriculture_and_nutrition: {
    tagline: 'From seed to harvest \u2014 the science of sustaining life.',
    description:
      'Learn about farming, food science, soil health, and nutrition. Practical knowledge that connects to real life on every farm and in every kitchen.',
    tip: 'Explore specific agricultural topics from the sidebar for hands-on learning.',
    suggestions: [
      {
        icon: 'eco',
        label: 'Crop farming',
        prompt: 'Explain the steps of preparing land for planting maize',
      },
      {
        icon: 'restaurant',
        label: 'Nutrition',
        prompt: 'What makes a balanced diet and why does it matter?',
      },
      {
        icon: 'water_drop',
        label: 'Soil & water',
        prompt: 'How does soil type affect which crops can grow?',
      },
    ],
  },
  creative_arts_and_sports: {
    tagline: 'Create. Express. Perform. Your imagination, unleashed.',
    description:
      'Explore visual arts, music, drama, and sports. Creativity is a skill that grows with practice \u2014 let\u2019s explore, critique, and create together.',
    tip: 'Use the sidebar to pick a strand: visual arts, music, performing arts, or sports.',
    suggestions: [
      {
        icon: 'palette',
        label: 'Visual arts',
        prompt: 'Teach me about the elements of design: line, colour, and texture',
      },
      {
        icon: 'music_note',
        label: 'Music',
        prompt: 'Explain the basics of rhythm and melody in music',
      },
      {
        icon: 'sports_soccer',
        label: 'Sports',
        prompt: 'What are the key rules and skills needed for football?',
      },
    ],
  },
  pre_technical_studies: {
    tagline: 'Design it. Build it. Solve real problems.',
    description:
      'From technical drawing to woodwork, electricity to metalwork \u2014 learn the foundations of engineering and technology with hands-on concepts.',
    tip: 'Select a specific technical strand from the sidebar for focused learning.',
    suggestions: [
      {
        icon: 'architecture',
        label: 'Technical drawing',
        prompt: 'Teach me the basics of orthographic projection',
      },
      {
        icon: 'electrical_services',
        label: 'Electricity',
        prompt: 'Explain simple electrical circuits with examples',
      },
      {
        icon: 'construction',
        label: 'Woodwork',
        prompt: 'What are the basic woodwork joints and when is each one used?',
      },
    ],
  },
  cre: {
    tagline: 'Faith, values, and the big questions of life.',
    description:
      'Explore Christian teachings, moral values, and how faith connects to everyday life. A safe, respectful space for deep questions and thoughtful discussion.',
    tip: 'Browse specific CRE topics from the sidebar for structured study.',
    suggestions: [
      {
        icon: 'menu_book',
        label: 'Bible study',
        prompt: 'Explain the main teachings from the creation story in Genesis',
      },
      {
        icon: 'favorite',
        label: 'Values & ethics',
        prompt: 'How do Christian values apply to everyday school life?',
      },
      {
        icon: 'help',
        label: 'Explore a topic',
        prompt: 'What does the Bible teach about forgiveness?',
      },
    ],
  },
};

/** Fallback for subjects not in the map */
export const DEFAULT_WELCOME: SubjectWelcome = {
  tagline: 'Your personal AI study companion.',
  description:
    'Ask questions, get explanations, practise problems, or just explore. I\u2019m here to help you learn at your own pace.',
  tip: 'Pick a specific topic from the sidebar for focused tutoring.',
  suggestions: [
    {
      icon: 'auto_awesome',
      label: 'Explain a concept',
      prompt: 'Explain the most important concept I should know in this subject',
    },
    {
      icon: 'edit_note',
      label: 'Practice problem',
      prompt: 'Give me a practice problem to work on',
    },
    {
      icon: 'quiz',
      label: 'Test me',
      prompt: 'Quiz me on key topics for my grade level',
    },
  ],
};
