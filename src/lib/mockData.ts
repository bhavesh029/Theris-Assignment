export interface PatientProfile {
  id: string;
  name: string;
  age: number;
  presentingConcerns: string[];
  recentSessionNotes: string[];
}

export const patients: PatientProfile[] = [
  {
    id: "pt-001",
    name: "Maya Rodriguez",
    age: 34,
    presentingConcerns: [
      "Generalized anxiety disorder",
      "Work-related stress and burnout",
      "Difficulty maintaining boundaries in relationships",
    ],
    recentSessionNotes: [
      "Session 12 (Jun 21): Maya reported increased anxiety around a looming project deadline. She described catastrophic thinking patterns — imagining worst-case termination scenarios. We practiced cognitive restructuring using a thought record. She identified 'I'm going to get fired' as an automatic thought and reframed it to 'I have evidence of strong performance reviews.' Homework: daily thought records for work-related worry.",
      "Session 11 (Jun 14): Explored Maya's pattern of over-committing at work to avoid perceived rejection. She connected this to childhood dynamics with a critical parent. Introduced the concept of 'good enough' performance vs. perfectionism. Maya expressed interest in assertiveness skills for declining extra tasks.",
      "Session 10 (Jun 7): Maya arrived visibly tense, reporting a panic episode on Monday. We used grounding techniques (5-4-3-2-1 sensory exercise) in session. Discussed her sleep hygiene — she has been averaging 4–5 hours. Recommended sleep restriction protocol and a referral to her PCP for sleep evaluation.",
    ],
  },
  {
    id: "pt-002",
    name: "James Whitfield",
    age: 28,
    presentingConcerns: [
      "Major depressive disorder (recurrent)",
      "Social withdrawal and isolation",
      "Grief and loss — death of a sibling 18 months ago",
    ],
    recentSessionNotes: [
      "Session 8 (Jun 22): James appeared more engaged than in previous sessions. He reported attending a friend's small gathering over the weekend — his first social outing in months. Explored the emotions that arose: guilt for 'enjoying himself' while grieving. Normalized the coexistence of grief and positive experience. He mentioned his brother's birthday is next month and expressed dread.",
      "Session 7 (Jun 15): James described persistent low motivation and difficulty getting out of bed. PHQ-9 score: 18 (moderately severe). We reviewed behavioral activation strategies and created a minimal daily activity schedule. He agreed to try one small activity per day (e.g., a 10-minute walk). He disclosed he stopped taking his SSRI two weeks ago without consulting his psychiatrist — urged re-engagement with prescriber.",
      "Session 6 (Jun 8): Focused on the grief timeline. James expressed anger toward the driver in the car accident. We used an empty chair technique. Strong emotional release — James cried for the first time in session. He said he feels like he is 'stuck at the moment of the phone call' when he learned the news. Discussed potential EMDR referral for trauma processing.",
    ],
  },
];

/**
 * Returns the currently active patient for this session.
 * In a production app this would query a database or session context.
 */
export function getActivePatient(): PatientProfile {
  return patients[0];
}
