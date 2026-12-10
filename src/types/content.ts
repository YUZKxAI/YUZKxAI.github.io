export type NavSection = 'home' | 'agents' | 'theories' | 'projects' | 'chronicle';

export interface RoleCategory {
  id: string;
  zh: string;
  en: string;
}

export interface RoleSection {
  heading: string;
  content: string;
}

export interface AgentRole {
  id: string;
  name_zh: string;
  name_en: string;
  category: string;
  category_zh: string;
  category_en: string;
  summary_zh: string;
  summary_en: string;
  tags: string[];
  model_tier: 'frontier' | 'balanced' | 'fast' | string;
  version: string;
  updated: string;
  source_path: string;
  sections: RoleSection[];
  prompt_markdown: string;
  related_theories?: string[];
  related_projects?: string[];
  related_roles?: string[];
}

export interface RolesDataset {
  count: number;
  categories: RoleCategory[];
  mandatory_sections: string[];
  roles: AgentRole[];
}

export interface DomainItem {
  id: string;
  zh: string;
  en: string;
}

export interface SubtopicItem {
  id: string;
  zh: string;
  en: string;
}

export interface TheorySection {
  heading: string;
  content: string;
}

export interface TheoryEntry {
  id: string;
  title_zh: string;
  title_en: string;
  domain: string;
  domain_zh: string;
  domain_en: string;
  year: number;
  published: string;
  authors: string;
  org: string;
  summary_zh: string;
  summary_en: string;
  scope_zh: string;
  scope_en: string;
  impact_zh: string;
  impact_en: string;
  paper_title: string;
  paper_url: string;
  website_url: string;
  repo_url: string;
  tags: string[];
  citation_key: string;
  subtopic?: string;
  subtopic_zh?: string;
  subtopic_en?: string;
  citation_md: string;
  citation_bibtex: string;
  read_minutes: number;
  source_path: string;
  sections: TheorySection[];
  body_markdown: string;
  related_theories?: string[];
  related_projects?: string[];
  related_roles?: string[];
}

export type TheorySummary = Omit<
  TheoryEntry,
  'sections' | 'body_markdown' | 'citation_md' | 'citation_bibtex'
>;

export interface TheoriesDataset {
  count: number;
  domains: DomainItem[];
  subtopics: SubtopicItem[];
  mandatory_sections: string[];
  entries: TheoryEntry[];
}

export interface TheoryCatalogDataset {
  count: number;
  domains: DomainItem[];
  subtopics: SubtopicItem[];
  entries: TheorySummary[];
}

export interface ProjectCategory {
  id: string;
  zh: string;
  en: string;
}

export interface ProjectKind {
  id: string;
  zh: string;
  en: string;
}

export interface OpenSourceProject {
  id: string;
  repo: string;
  url: string;
  category: string;
  kind: string;
  stars: number;
  language: string;
  license: string;
  pushed_at: string;
  summary_zh: string;
  summary_en: string;
  best_for_zh: string;
  best_for_en: string;
  tags: string[];
  install_cmd: string;
  owner: string;
  name: string;
  category_zh: string;
  category_en: string;
  kind_zh: string;
  kind_en: string;
  related_theories?: string[];
  related_projects?: string[];
  related_roles?: string[];
}

export interface TrackStep {
  theory_id: string;
  note_zh: string;
  note_en: string;
}

export interface CuratedTrack {
  id: string;
  title_zh: string;
  title_en: string;
  summary_zh: string;
  summary_en: string;
  audience_zh: string;
  audience_en: string;
  steps: TrackStep[];
  projects: string[];
  roles: string[];
}

export interface TracksDataset {
  count: number;
  tracks: CuratedTrack[];
}

export interface ProjectsDataset {
  count: number;
  categories: ProjectCategory[];
  kinds: ProjectKind[];
  projects: OpenSourceProject[];
}

export interface ChronicleMilestone {
  date: string;
  title_zh: string;
  title_en: string;
  note_zh: string;
  note_en: string;
  commit?: string;
  href?: string;
  link_label_zh?: string;
  link_label_en?: string;
  pr_number?: number;
  pr_url?: string;
  issues?: number[];
  version?: string;
  is_release_head?: boolean;
  bump?: 'major' | 'minor' | 'patch';
}

export interface ChronicleRelease {
  version: string;
  major: number;
  series: string;
  versions: string[];
  current?: boolean;
  date_range: string;
  title_zh: string;
  title_en: string;
  summary_zh: string;
  summary_en: string;
  snapshot_zh: string[];
  snapshot_en: string[];
  pr_number?: number;
  pr_url?: string;
  issues?: number[];
  milestones: ChronicleMilestone[];
}

export interface ChronicleDataset {
  current_version: string;
  total_tags: number;
  releases: ChronicleRelease[];
}
