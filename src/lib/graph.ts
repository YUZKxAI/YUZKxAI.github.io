import projectsRaw from '../data/projects.json';
import rolesRaw from '../data/roles.json';
import theoriesRaw from '../data/theories.json';
import tracksRaw from '../data/tracks.json';
import type {
  AgentRole,
  CuratedTrack,
  OpenSourceProject,
  ProjectsDataset,
  RolesDataset,
  TheoriesDataset,
  TheoryEntry,
  TracksDataset,
} from '../types/content';

export interface TheoryLinkRef {
  id: string;
  title_zh: string;
  title_en: string;
  year: number;
  domain_zh: string;
  domain_en: string;
}

export interface ProjectLinkRef {
  id: string;
  repo: string;
  stars: number;
  category_zh: string;
  category_en: string;
  summary_zh: string;
  summary_en: string;
}

export interface RoleLinkRef {
  id: string;
  name_zh: string;
  name_en: string;
  category_zh: string;
  category_en: string;
  summary_zh: string;
  summary_en: string;
}

export interface TrackLinkRef {
  id: string;
  title_zh: string;
  title_en: string;
  step_index?: number;
  total_steps: number;
}

export interface TheoryConnections {
  tracks: TrackLinkRef[];
  projects: ProjectLinkRef[];
  roles: RoleLinkRef[];
  theories: TheoryLinkRef[];
}

export interface ProjectRelations {
  theories: TheoryLinkRef[];
  roles: RoleLinkRef[];
  tracks: TrackLinkRef[];
}

export interface RoleRelations {
  theories: TheoryLinkRef[];
  projects: ProjectLinkRef[];
  roles: RoleLinkRef[];
  tracks: TrackLinkRef[];
}

const theoriesData = theoriesRaw as TheoriesDataset;
const projectsData = projectsRaw as ProjectsDataset;
const rolesData = rolesRaw as RolesDataset;
const tracksData = tracksRaw as TracksDataset;

const theoryMap = new Map<string, TheoryEntry>(theoriesData.entries.map((e) => [e.id, e]));
const projectMap = new Map<string, OpenSourceProject>(projectsData.projects.map((p) => [p.id, p]));
const roleMap = new Map<string, AgentRole>(rolesData.roles.map((r) => [r.id, r]));

function addEdge(map: Map<string, Set<string>>, from: string, to: string) {
  if (!from || !to) return;
  let set = map.get(from);
  if (!set) {
    set = new Set<string>();
    map.set(from, set);
  }
  set.add(to);
}

const theoryToTheories = new Map<string, Set<string>>();
const theoryToProjects = new Map<string, Set<string>>();
const theoryToRoles = new Map<string, Set<string>>();
const projectToTheories = new Map<string, Set<string>>();
const projectToRoles = new Map<string, Set<string>>();
const roleToTheories = new Map<string, Set<string>>();
const roleToProjects = new Map<string, Set<string>>();
const roleToRoles = new Map<string, Set<string>>();

for (const entry of theoriesData.entries) {
  for (const tid of entry.related_theories || []) {
    if (tid !== entry.id && theoryMap.has(tid)) {
      addEdge(theoryToTheories, entry.id, tid);
      addEdge(theoryToTheories, tid, entry.id);
    }
  }
  for (const pid of entry.related_projects || []) {
    if (projectMap.has(pid)) {
      addEdge(theoryToProjects, entry.id, pid);
      addEdge(projectToTheories, pid, entry.id);
    }
  }
  for (const rid of entry.related_roles || []) {
    if (roleMap.has(rid)) {
      addEdge(theoryToRoles, entry.id, rid);
      addEdge(roleToTheories, rid, entry.id);
    }
  }
}

for (const project of projectsData.projects) {
  for (const tid of project.related_theories || []) {
    if (theoryMap.has(tid)) {
      addEdge(projectToTheories, project.id, tid);
      addEdge(theoryToProjects, tid, project.id);
    }
  }
  for (const rid of project.related_roles || []) {
    if (roleMap.has(rid)) {
      addEdge(projectToRoles, project.id, rid);
      addEdge(roleToProjects, rid, project.id);
    }
  }
}

for (const role of rolesData.roles) {
  for (const tid of role.related_theories || []) {
    if (theoryMap.has(tid)) {
      addEdge(roleToTheories, role.id, tid);
      addEdge(theoryToRoles, tid, role.id);
    }
  }
  for (const pid of role.related_projects || []) {
    if (projectMap.has(pid)) {
      addEdge(roleToProjects, role.id, pid);
      addEdge(projectToRoles, pid, role.id);
    }
  }
  for (const other of role.related_roles || []) {
    if (other !== role.id && roleMap.has(other)) {
      addEdge(roleToRoles, role.id, other);
      addEdge(roleToRoles, other, role.id);
    }
  }
}

function toTheoryRef(e: TheoryEntry): TheoryLinkRef {
  return {
    id: e.id,
    title_zh: e.title_zh,
    title_en: e.title_en,
    year: e.year,
    domain_zh: e.domain_zh,
    domain_en: e.domain_en,
  };
}

function toProjectRef(p: OpenSourceProject): ProjectLinkRef {
  return {
    id: p.id,
    repo: p.repo,
    stars: p.stars,
    category_zh: p.category_zh,
    category_en: p.category_en,
    summary_zh: p.summary_zh,
    summary_en: p.summary_en,
  };
}

function toRoleRef(r: AgentRole): RoleLinkRef {
  return {
    id: r.id,
    name_zh: r.name_zh,
    name_en: r.name_en,
    category_zh: r.category_zh,
    category_en: r.category_en,
    summary_zh: r.summary_zh,
    summary_en: r.summary_en,
  };
}

function sortTheories(ids: Set<string> | undefined): TheoryLinkRef[] {
  if (!ids) return [];
  return [...ids]
    .map((id) => theoryMap.get(id))
    .filter((e): e is TheoryEntry => Boolean(e))
    .sort((a, b) => {
      const cmp = String(b.published || b.year || '').localeCompare(
        String(a.published || a.year || '')
      );
      return cmp !== 0 ? cmp : a.id.localeCompare(b.id);
    })
    .map(toTheoryRef);
}

function sortProjects(ids: Set<string> | undefined): ProjectLinkRef[] {
  if (!ids) return [];
  return [...ids]
    .map((id) => projectMap.get(id))
    .filter((p): p is OpenSourceProject => Boolean(p))
    .sort((a, b) => b.stars - a.stars || a.repo.localeCompare(b.repo))
    .map(toProjectRef);
}

function sortRoles(ids: Set<string> | undefined): RoleLinkRef[] {
  if (!ids) return [];
  return [...ids]
    .map((id) => roleMap.get(id))
    .filter((r): r is AgentRole => Boolean(r))
    .sort((a, b) => a.id.localeCompare(b.id))
    .map(toRoleRef);
}

export function getTracks(): CuratedTrack[] {
  return tracksData.tracks;
}

export function getTheoryConnections(theoryId: string): TheoryConnections {
  const tracks: TrackLinkRef[] = [];
  for (const track of tracksData.tracks) {
    const idx = track.steps.findIndex((s) => s.theory_id === theoryId);
    if (idx >= 0) {
      tracks.push({
        id: track.id,
        title_zh: track.title_zh,
        title_en: track.title_en,
        step_index: idx + 1,
        total_steps: track.steps.length,
      });
    }
  }

  return {
    tracks,
    projects: sortProjects(theoryToProjects.get(theoryId)),
    roles: sortRoles(theoryToRoles.get(theoryId)),
    theories: sortTheories(theoryToTheories.get(theoryId)),
  };
}

export function buildProjectRelationsMap(): Record<string, ProjectRelations> {
  const result: Record<string, ProjectRelations> = {};
  for (const project of projectsData.projects) {
    const tracks: TrackLinkRef[] = tracksData.tracks
      .filter((t) => t.projects.includes(project.id))
      .map((t) => ({
        id: t.id,
        title_zh: t.title_zh,
        title_en: t.title_en,
        total_steps: t.steps.length,
      }));
    const theories = sortTheories(projectToTheories.get(project.id));
    const roles = sortRoles(projectToRoles.get(project.id));
    if (theories.length > 0 || roles.length > 0 || tracks.length > 0) {
      result[project.id] = { theories, roles, tracks };
    }
  }
  return result;
}

export function buildRoleRelationsMap(): Record<string, RoleRelations> {
  const result: Record<string, RoleRelations> = {};
  for (const role of rolesData.roles) {
    const tracks: TrackLinkRef[] = tracksData.tracks
      .filter((t) => t.roles.includes(role.id))
      .map((t) => ({
        id: t.id,
        title_zh: t.title_zh,
        title_en: t.title_en,
        total_steps: t.steps.length,
      }));
    result[role.id] = {
      theories: sortTheories(roleToTheories.get(role.id)),
      projects: sortProjects(roleToProjects.get(role.id)),
      roles: sortRoles(roleToRoles.get(role.id)),
      tracks,
    };
  }
  return result;
}

export function resolveTrackEntities(track: CuratedTrack) {
  return {
    track,
    steps: track.steps
      .map((step, idx) => {
        const entry = theoryMap.get(step.theory_id);
        if (!entry) return null;
        return {
          index: idx + 1,
          note_zh: step.note_zh,
          note_en: step.note_en,
          entry,
        };
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item)),
    projects: track.projects
      .map((pid) => projectMap.get(pid))
      .filter((p): p is OpenSourceProject => Boolean(p)),
    roles: track.roles.map((rid) => roleMap.get(rid)).filter((r): r is AgentRole => Boolean(r)),
  };
}
