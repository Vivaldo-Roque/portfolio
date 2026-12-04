/**
 * ============================================================================
 * DADOS DA JORNADA ("ORIGIN STORY" — FORMAÇÃO, EXPERIÊNCIA E CERTIFICAÇÕES)
 * ============================================================================
 * Aqui defines a estrutura e os anos/períodos da tua linha temporal.
 * Os textos traduzidos estão em `src/locales/{pt,en}/origin.yaml`.
 *
 * Para adicionar uma nova formação ou certificação:
 * 1. Adiciona um novo item à lista correspondente abaixo.
 * 2. Adiciona as chaves de tradução em `src/locales/pt/origin.yaml` e `src/locales/en/origin.yaml`.
 */

export type TimelineItemConfig = {
  periodKey?: string;
  periodLiteral?: string;
  titleKey: string;
  placeKey: string;
  bodyKey: string;
  projectId?: string;
  linkLabelKey?: string;
};

export const ACADEMIC_TIMELINE: TimelineItemConfig[] = [
  {
    periodKey: "academic_0_period",
    titleKey: "academic_0_title",
    placeKey: "academic_0_place",
    bodyKey: "academic_0_body",
  },
  {
    periodKey: "academic_1_period",
    titleKey: "academic_1_title",
    placeKey: "academic_1_place",
    bodyKey: "academic_1_body",
  },
  {
    periodKey: "academic_2_period",
    titleKey: "academic_2_title",
    placeKey: "academic_2_place",
    bodyKey: "academic_2_body",
  },
  {
    periodKey: "academic_3_period",
    titleKey: "academic_3_title",
    placeKey: "academic_3_place",
    bodyKey: "academic_3_body",
  },
  {
    periodKey: "academic_4_period",
    titleKey: "academic_4_title",
    placeKey: "academic_4_place",
    bodyKey: "academic_4_body",
  },
];

export const EXPERIENCE_TIMELINE: TimelineItemConfig[] = [
  {
    periodKey: "experience_0_period",
    titleKey: "experience_0_title",
    placeKey: "experience_0_place",
    bodyKey: "experience_0_body",
    projectId: "cfop_trainer",
    linkLabelKey: "experience_view_project",
  },
  {
    periodKey: "experience_1_period",
    titleKey: "experience_1_title",
    placeKey: "experience_1_place",
    bodyKey: "experience_1_body",
    projectId: "cftv_hikvision",
    linkLabelKey: "experience_view_project",
  },
];

export const CERTIFICATIONS_TIMELINE: TimelineItemConfig[] = [
  {
    periodKey: "certifications_0_period",
    titleKey: "certifications_0_title",
    placeKey: "certifications_0_place",
    bodyKey: "certifications_0_body",
  },
  {
    periodKey: "certifications_1_period",
    titleKey: "certifications_1_title",
    placeKey: "certifications_1_place",
    bodyKey: "certifications_1_body",
  },
  {
    periodKey: "origin_period_ongoing",
    titleKey: "certifications_2_title",
    placeKey: "certifications_2_place",
    bodyKey: "certifications_2_body",
  },
];

export const SOFT_SKILL_KEYS = [
  "soft_problem_solving",
  "soft_algorithmic_thinking",
  "soft_clean_code",
  "soft_git_flow",
  "soft_agile",
  "soft_code_review",
  "soft_peer_mentoring",
  "soft_technical_comm",
  "soft_languages",
] as const;
