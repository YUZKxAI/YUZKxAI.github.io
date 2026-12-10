use std::collections::HashSet;
use std::fs;
use std::path::Path;

use serde::Deserialize;
use serde_json::Value;
use url::Url;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct ValidationSummary {
    pub theories: usize,
    pub projects: usize,
    pub roles: usize,
    pub tracks: usize,
}

#[derive(Debug, Deserialize)]
struct IdMeta {
    id: String,
    zh: String,
    en: String,
}

#[derive(Debug, Deserialize)]
struct SectionItem {
    heading: String,
    content: String,
}

#[derive(Debug, Deserialize)]
struct TheoriesDataset {
    count: usize,
    domains: Vec<IdMeta>,
    subtopics: Vec<IdMeta>,
    mandatory_sections: Vec<String>,
    entries: Vec<TheoryEntry>,
}

#[derive(Debug, Deserialize)]
struct TheoryEntry {
    id: String,
    title_zh: String,
    title_en: String,
    domain: String,
    domain_zh: String,
    domain_en: String,
    year: i32,
    published: String,
    authors: String,
    org: String,
    summary_zh: String,
    summary_en: String,
    scope_zh: String,
    scope_en: String,
    impact_zh: String,
    impact_en: String,
    paper_title: String,
    paper_url: String,
    #[serde(default)]
    website_url: String,
    #[serde(default)]
    repo_url: String,
    tags: Vec<String>,
    citation_key: String,
    #[serde(default)]
    subtopic: String,
    citation_md: String,
    citation_bibtex: String,
    read_minutes: u32,
    source_path: String,
    sections: Vec<SectionItem>,
    body_markdown: String,
    #[serde(default)]
    related_theories: Vec<String>,
    #[serde(default)]
    related_projects: Vec<String>,
    #[serde(default)]
    related_roles: Vec<String>,
}

#[derive(Debug, Deserialize)]
struct ProjectsDataset {
    count: usize,
    categories: Vec<IdMeta>,
    kinds: Vec<IdMeta>,
    projects: Vec<ProjectEntry>,
}

#[derive(Debug, Deserialize)]
struct ProjectEntry {
    id: String,
    repo: String,
    url: String,
    category: String,
    kind: String,
    stars: u64,
    language: String,
    license: String,
    pushed_at: String,
    summary_zh: String,
    summary_en: String,
    best_for_zh: String,
    best_for_en: String,
    tags: Vec<String>,
    install_cmd: String,
    owner: String,
    name: String,
    category_zh: String,
    category_en: String,
    kind_zh: String,
    kind_en: String,
    #[serde(default)]
    related_theories: Vec<String>,
    #[serde(default)]
    related_projects: Vec<String>,
    #[serde(default)]
    related_roles: Vec<String>,
}

#[derive(Debug, Deserialize)]
struct RolesDataset {
    count: usize,
    categories: Vec<IdMeta>,
    mandatory_sections: Vec<String>,
    roles: Vec<RoleEntry>,
}

#[derive(Debug, Deserialize)]
struct RoleEntry {
    id: String,
    name_zh: String,
    name_en: String,
    category: String,
    category_zh: String,
    category_en: String,
    summary_zh: String,
    summary_en: String,
    tags: Vec<String>,
    model_tier: String,
    version: String,
    updated: String,
    source_path: String,
    sections: Vec<SectionItem>,
    prompt_markdown: String,
    #[serde(default)]
    related_theories: Vec<String>,
    #[serde(default)]
    related_projects: Vec<String>,
    #[serde(default)]
    related_roles: Vec<String>,
}

#[derive(Debug, Deserialize)]
struct TracksDataset {
    count: usize,
    tracks: Vec<TrackEntry>,
}

#[derive(Debug, Deserialize)]
struct TrackEntry {
    id: String,
    title_zh: String,
    title_en: String,
    summary_zh: String,
    summary_en: String,
    audience_zh: String,
    audience_en: String,
    steps: Vec<TrackStep>,
    projects: Vec<String>,
    roles: Vec<String>,
}

#[derive(Debug, Deserialize)]
struct TrackStep {
    theory_id: String,
    note_zh: String,
    note_en: String,
}

/// Validate all dataset JSON files under `data_dir`.
pub fn run(data_dir: &Path) -> Result<ValidationSummary, Vec<String>> {
    let mut errors = Vec::new();

    let theories_ds = match read_json::<TheoriesDataset>(&data_dir.join("theories.json")) {
        Ok(ds) => {
            validate_theories(&ds, &mut errors);
            Some(ds)
        }
        Err(err) => {
            errors.push(err);
            None
        }
    };

    let projects_ds = match read_json::<ProjectsDataset>(&data_dir.join("projects.json")) {
        Ok(ds) => {
            validate_projects(&ds, &mut errors);
            Some(ds)
        }
        Err(err) => {
            errors.push(err);
            None
        }
    };

    let roles_ds = match read_json::<RolesDataset>(&data_dir.join("roles.json")) {
        Ok(ds) => {
            validate_roles(&ds, &mut errors);
            Some(ds)
        }
        Err(err) => {
            errors.push(err);
            None
        }
    };

    let tracks_ds = match read_json::<TracksDataset>(&data_dir.join("tracks.json")) {
        Ok(ds) => Some(ds),
        Err(err) => {
            errors.push(err);
            None
        }
    };

    if let (Some(theories), Some(projects), Some(roles)) = (&theories_ds, &projects_ds, &roles_ds) {
        let theory_ids: HashSet<&str> = theories.entries.iter().map(|e| e.id.as_str()).collect();
        let project_ids: HashSet<&str> = projects.projects.iter().map(|p| p.id.as_str()).collect();
        let role_ids: HashSet<&str> = roles.roles.iter().map(|r| r.id.as_str()).collect();

        validate_cross_references(
            theories,
            projects,
            roles,
            &theory_ids,
            &project_ids,
            &role_ids,
            &mut errors,
        );

        if let Some(tracks) = &tracks_ds {
            validate_tracks(tracks, &theory_ids, &project_ids, &role_ids, &mut errors);
        }
    }

    match read_json::<Value>(&data_dir.join("chronicle-overrides.json")) {
        Ok(val) => {
            if !val.is_object() {
                errors.push("chronicle-overrides.json: root must be a JSON object".to_string());
            }
        }
        Err(err) => errors.push(err),
    }

    if errors.is_empty() {
        Ok(ValidationSummary {
            theories: theories_ds.map_or(0, |ds| ds.entries.len()),
            projects: projects_ds.map_or(0, |ds| ds.projects.len()),
            roles: roles_ds.map_or(0, |ds| ds.roles.len()),
            tracks: tracks_ds.map_or(0, |ds| ds.tracks.len()),
        })
    } else {
        Err(errors)
    }
}

fn read_json<T: for<'de> Deserialize<'de>>(path: &Path) -> Result<T, String> {
    let raw = fs::read_to_string(path)
        .map_err(|err| format!("{}: failed to read file: {err}", path.display()))?;
    serde_json::from_str::<T>(&raw)
        .map_err(|err| format!("{}: invalid JSON/schema: {err}", path.display()))
}

fn validate_id_meta_list(
    file: &str,
    field: &str,
    items: &[IdMeta],
    errors: &mut Vec<String>,
) -> HashSet<String> {
    let mut ids = HashSet::new();
    if items.is_empty() {
        errors.push(format!("{file}: '{field}' must not be empty"));
        return ids;
    }
    for item in items {
        let id = item.id.trim();
        if id.is_empty() || item.zh.trim().is_empty() || item.en.trim().is_empty() {
            errors.push(format!(
                "{file}: '{field}' contains an entry with empty id/zh/en"
            ));
            continue;
        }
        if !ids.insert(id.to_string()) {
            errors.push(format!("{file}: duplicate {field} id '{id}'"));
        }
    }
    ids
}

fn require_non_empty(ctx: &str, field: &str, val: &str, errors: &mut Vec<String>) {
    if val.trim().is_empty() {
        errors.push(format!("{ctx}: field '{field}' must not be empty"));
    }
}

fn require_non_empty_tags(ctx: &str, tags: &[String], errors: &mut Vec<String>) {
    if tags.is_empty() || tags.iter().any(|t| t.trim().is_empty()) {
        errors.push(format!(
            "{ctx}: 'tags' must be a non-empty list of non-empty strings"
        ));
    }
}

fn is_valid_iso_date(s: &str) -> bool {
    let bytes = s.as_bytes();
    if bytes.len() != 10 || bytes[4] != b'-' || bytes[7] != b'-' {
        return false;
    }
    let year_ok = s[0..4].chars().all(|c| c.is_ascii_digit());
    let month: u32 = match s[5..7].parse() {
        Ok(m) => m,
        Err(_) => return false,
    };
    let day: u32 = match s[8..10].parse() {
        Ok(d) => d,
        Err(_) => return false,
    };
    year_ok && (1..=12).contains(&month) && (1..=31).contains(&day)
}

fn validate_https_url(ctx: &str, field: &str, raw: &str, errors: &mut Vec<String>) -> Option<Url> {
    let trimmed = raw.trim();
    match Url::parse(trimmed) {
        Ok(parsed) if parsed.scheme() == "https" && parsed.host_str().is_some() => Some(parsed),
        Ok(_) => {
            errors.push(format!(
                "{ctx}: field '{field}' must be an https:// URL with a host, got '{trimmed}'"
            ));
            None
        }
        Err(err) => {
            errors.push(format!(
                "{ctx}: field '{field}' is not a valid URL ('{trimmed}'): {err}"
            ));
            None
        }
    }
}

fn validate_sections(
    ctx: &str,
    sections: &[SectionItem],
    mandatory: &[String],
    errors: &mut Vec<String>,
) {
    let headings: Vec<&str> = sections.iter().map(|s| s.heading.trim()).collect();
    let expected: Vec<&str> = mandatory.iter().map(|s| s.trim()).collect();
    if headings != expected {
        errors.push(format!(
            "{ctx}: expected section headings {expected:?}, got {headings:?}"
        ));
        return;
    }
    for section in sections {
        if section.content.trim().is_empty() {
            errors.push(format!(
                "{ctx}: section '{}' must not have empty content",
                section.heading
            ));
        }
    }
}

fn validate_bibtex(ctx: &str, citation_key: &str, bibtex: &str, errors: &mut Vec<String>) {
    let trimmed = bibtex.trim();
    let Some(rest) = trimmed.strip_prefix('@') else {
        errors.push(format!("{ctx}: citation_bibtex must start with '@'"));
        return;
    };
    let Some(open_idx) = rest.find('{') else {
        errors.push(format!("{ctx}: citation_bibtex missing opening '{{'"));
        return;
    };
    let entry_type = rest[..open_idx].trim();
    if entry_type.is_empty() || !entry_type.chars().all(|c| c.is_ascii_alphabetic()) {
        errors.push(format!(
            "{ctx}: citation_bibtex has invalid entry type '{entry_type}'"
        ));
    }

    let after_brace = &rest[open_idx + 1..];
    let key_part = after_brace
        .split(',')
        .next()
        .map(str::trim)
        .unwrap_or_default();
    if key_part != citation_key.trim() {
        errors.push(format!(
            "{ctx}: citation_bibtex key '{key_part}' does not match citation_key '{citation_key}'"
        ));
    }

    if !trimmed.ends_with('}') {
        errors.push(format!("{ctx}: citation_bibtex must end with '}}'"));
    }

    let mut depth: i32 = 0;
    for ch in trimmed.chars() {
        match ch {
            '{' => depth += 1,
            '}' => {
                depth -= 1;
                if depth < 0 {
                    errors.push(format!("{ctx}: citation_bibtex has unmatched '}}'"));
                    return;
                }
            }
            _ => {}
        }
    }
    if depth != 0 {
        errors.push(format!("{ctx}: citation_bibtex has unbalanced braces"));
    }

    let lower = trimmed.to_ascii_lowercase();
    for field in ["title", "author", "year"] {
        if !lower.contains(field) {
            errors.push(format!("{ctx}: citation_bibtex is missing '{field}' field"));
        }
    }
}

fn validate_theories(ds: &TheoriesDataset, errors: &mut Vec<String>) {
    if ds.count != ds.entries.len() {
        errors.push(format!(
            "theories.json: count ({}) does not match entries.len() ({})",
            ds.count,
            ds.entries.len()
        ));
    }

    let domains = validate_id_meta_list("theories.json", "domains", &ds.domains, errors);
    let subtopics = validate_id_meta_list("theories.json", "subtopics", &ds.subtopics, errors);
    if ds.mandatory_sections.is_empty() {
        errors.push("theories.json: 'mandatory_sections' must not be empty".to_string());
    }

    let mut seen_ids = HashSet::new();
    let mut seen_keys = HashSet::new();

    for entry in &ds.entries {
        let ctx = format!("theories.json[{}]", entry.id);
        require_non_empty(&ctx, "id", &entry.id, errors);
        if !entry.id.trim().is_empty() && !seen_ids.insert(entry.id.clone()) {
            errors.push(format!("theories.json: duplicate id '{}'", entry.id));
        }

        require_non_empty(&ctx, "citation_key", &entry.citation_key, errors);
        if !entry.citation_key.trim().is_empty() && !seen_keys.insert(entry.citation_key.clone()) {
            errors.push(format!(
                "theories.json: duplicate citation_key '{}'",
                entry.citation_key
            ));
        }

        for (field, val) in [
            ("title_zh", &entry.title_zh),
            ("title_en", &entry.title_en),
            ("domain", &entry.domain),
            ("domain_zh", &entry.domain_zh),
            ("domain_en", &entry.domain_en),
            ("authors", &entry.authors),
            ("org", &entry.org),
            ("summary_zh", &entry.summary_zh),
            ("summary_en", &entry.summary_en),
            ("scope_zh", &entry.scope_zh),
            ("scope_en", &entry.scope_en),
            ("impact_zh", &entry.impact_zh),
            ("impact_en", &entry.impact_en),
            ("paper_title", &entry.paper_title),
            ("paper_url", &entry.paper_url),
            ("citation_md", &entry.citation_md),
            ("citation_bibtex", &entry.citation_bibtex),
            ("source_path", &entry.source_path),
            ("body_markdown", &entry.body_markdown),
        ] {
            require_non_empty(&ctx, field, val, errors);
        }

        if !(1950..=2100).contains(&entry.year) {
            errors.push(format!("{ctx}: year {} is out of 1950..=2100", entry.year));
        }
        if !is_valid_iso_date(&entry.published) {
            errors.push(format!(
                "{ctx}: published '{}' must match YYYY-MM-DD",
                entry.published
            ));
        }
        if entry.read_minutes == 0 {
            errors.push(format!("{ctx}: read_minutes must be >= 1"));
        }
        if !domains.contains(&entry.domain) {
            errors.push(format!("{ctx}: unknown domain '{}'", entry.domain));
        }
        if !entry.subtopic.trim().is_empty() && !subtopics.contains(&entry.subtopic) {
            errors.push(format!("{ctx}: unknown subtopic '{}'", entry.subtopic));
        }

        require_non_empty_tags(&ctx, &entry.tags, errors);
        validate_https_url(&ctx, "paper_url", &entry.paper_url, errors);
        if !entry.website_url.trim().is_empty() {
            validate_https_url(&ctx, "website_url", &entry.website_url, errors);
        }
        if !entry.repo_url.trim().is_empty() {
            validate_https_url(&ctx, "repo_url", &entry.repo_url, errors);
        }

        validate_bibtex(&ctx, &entry.citation_key, &entry.citation_bibtex, errors);
        validate_sections(&ctx, &entry.sections, &ds.mandatory_sections, errors);
    }
}

fn validate_projects(ds: &ProjectsDataset, errors: &mut Vec<String>) {
    if ds.count != ds.projects.len() {
        errors.push(format!(
            "projects.json: count ({}) does not match projects.len() ({})",
            ds.count,
            ds.projects.len()
        ));
    }

    let categories = validate_id_meta_list("projects.json", "categories", &ds.categories, errors);
    let kinds = validate_id_meta_list("projects.json", "kinds", &ds.kinds, errors);

    let mut seen_ids = HashSet::new();
    let mut seen_repos = HashSet::new();

    for project in &ds.projects {
        let ctx = format!("projects.json[{}]", project.id);
        require_non_empty(&ctx, "id", &project.id, errors);
        if !project.id.trim().is_empty() && !seen_ids.insert(project.id.clone()) {
            errors.push(format!("projects.json: duplicate id '{}'", project.id));
        }

        require_non_empty(&ctx, "repo", &project.repo, errors);
        if !project.repo.trim().is_empty() && !seen_repos.insert(project.repo.to_ascii_lowercase())
        {
            errors.push(format!("projects.json: duplicate repo '{}'", project.repo));
        }

        for (field, val) in [
            ("url", &project.url),
            ("category", &project.category),
            ("kind", &project.kind),
            ("language", &project.language),
            ("license", &project.license),
            ("summary_zh", &project.summary_zh),
            ("summary_en", &project.summary_en),
            ("best_for_zh", &project.best_for_zh),
            ("best_for_en", &project.best_for_en),
            ("install_cmd", &project.install_cmd),
            ("owner", &project.owner),
            ("name", &project.name),
            ("category_zh", &project.category_zh),
            ("category_en", &project.category_en),
            ("kind_zh", &project.kind_zh),
            ("kind_en", &project.kind_en),
        ] {
            require_non_empty(&ctx, field, val, errors);
        }

        if let Some((owner, name)) = project.repo.split_once('/') {
            if owner != project.owner || name != project.name || name.contains('/') {
                errors.push(format!(
                    "{ctx}: repo '{}' does not match owner '{}' / name '{}'",
                    project.repo, project.owner, project.name
                ));
            }
        } else {
            errors.push(format!(
                "{ctx}: repo '{}' must be formatted as owner/name",
                project.repo
            ));
        }

        if let Some(parsed) = validate_https_url(&ctx, "url", &project.url, errors) {
            if parsed.host_str() != Some("github.com") {
                errors.push(format!("{ctx}: url '{}' must host github.com", project.url));
            } else {
                let expected_path = format!("/{}", project.repo.to_ascii_lowercase());
                let actual_path = parsed.path().trim_end_matches('/').to_ascii_lowercase();
                if actual_path != expected_path {
                    errors.push(format!(
                        "{ctx}: url path '{}' does not match repo '{}'",
                        parsed.path(),
                        project.repo
                    ));
                }
            }
        }

        if !categories.contains(&project.category) {
            errors.push(format!("{ctx}: unknown category '{}'", project.category));
        }
        if !kinds.contains(&project.kind) {
            errors.push(format!("{ctx}: unknown kind '{}'", project.kind));
        }
        if !is_valid_iso_date(&project.pushed_at) {
            errors.push(format!(
                "{ctx}: pushed_at '{}' must match YYYY-MM-DD",
                project.pushed_at
            ));
        }
        // Keep stars read-validated through u64 deserialization; verify tags non-empty.
        let _ = project.stars;
        require_non_empty_tags(&ctx, &project.tags, errors);
    }
}

fn validate_roles(ds: &RolesDataset, errors: &mut Vec<String>) {
    if ds.count != ds.roles.len() {
        errors.push(format!(
            "roles.json: count ({}) does not match roles.len() ({})",
            ds.count,
            ds.roles.len()
        ));
    }

    let categories = validate_id_meta_list("roles.json", "categories", &ds.categories, errors);
    if ds.mandatory_sections.is_empty() {
        errors.push("roles.json: 'mandatory_sections' must not be empty".to_string());
    }

    let mut seen_ids = HashSet::new();
    let valid_tiers = ["frontier", "reasoning", "balanced", "fast"];

    for role in &ds.roles {
        let ctx = format!("roles.json[{}]", role.id);
        require_non_empty(&ctx, "id", &role.id, errors);
        if !role.id.trim().is_empty() && !seen_ids.insert(role.id.clone()) {
            errors.push(format!("roles.json: duplicate id '{}'", role.id));
        }

        for (field, val) in [
            ("name_zh", &role.name_zh),
            ("name_en", &role.name_en),
            ("category", &role.category),
            ("category_zh", &role.category_zh),
            ("category_en", &role.category_en),
            ("summary_zh", &role.summary_zh),
            ("summary_en", &role.summary_en),
            ("model_tier", &role.model_tier),
            ("version", &role.version),
            ("updated", &role.updated),
            ("source_path", &role.source_path),
            ("prompt_markdown", &role.prompt_markdown),
        ] {
            require_non_empty(&ctx, field, val, errors);
        }

        if !categories.contains(&role.category) {
            errors.push(format!("{ctx}: unknown category '{}'", role.category));
        }
        if !valid_tiers.contains(&role.model_tier.as_str()) {
            errors.push(format!(
                "{ctx}: invalid model_tier '{}', expected one of {valid_tiers:?}",
                role.model_tier
            ));
        }
        if !is_valid_iso_date(&role.updated) {
            errors.push(format!(
                "{ctx}: updated '{}' must match YYYY-MM-DD",
                role.updated
            ));
        }

        require_non_empty_tags(&ctx, &role.tags, errors);
        validate_sections(&ctx, &role.sections, &ds.mandatory_sections, errors);
    }
}

fn validate_ref_list(
    ctx: &str,
    field: &str,
    refs: &[String],
    valid_ids: &HashSet<&str>,
    self_id: Option<&str>,
    errors: &mut Vec<String>,
) {
    let mut seen = HashSet::new();
    for raw in refs {
        let id = raw.trim();
        if id.is_empty() {
            errors.push(format!("{ctx}: '{field}' contains an empty ID"));
            continue;
        }
        if !seen.insert(id) {
            errors.push(format!("{ctx}: '{field}' contains duplicate ID '{id}'"));
        }
        if self_id == Some(id) {
            errors.push(format!("{ctx}: '{field}' must not self-reference '{id}'"));
        }
        if !valid_ids.contains(id) {
            errors.push(format!("{ctx}: '{field}' references unknown ID '{id}'"));
        }
    }
}

fn validate_cross_references(
    theories: &TheoriesDataset,
    projects: &ProjectsDataset,
    roles: &RolesDataset,
    theory_ids: &HashSet<&str>,
    project_ids: &HashSet<&str>,
    role_ids: &HashSet<&str>,
    errors: &mut Vec<String>,
) {
    for entry in &theories.entries {
        let ctx = format!("theories.json[{}]", entry.id);
        validate_ref_list(
            &ctx,
            "related_theories",
            &entry.related_theories,
            theory_ids,
            Some(entry.id.as_str()),
            errors,
        );
        validate_ref_list(
            &ctx,
            "related_projects",
            &entry.related_projects,
            project_ids,
            None,
            errors,
        );
        validate_ref_list(
            &ctx,
            "related_roles",
            &entry.related_roles,
            role_ids,
            None,
            errors,
        );
    }

    for project in &projects.projects {
        let ctx = format!("projects.json[{}]", project.id);
        validate_ref_list(
            &ctx,
            "related_theories",
            &project.related_theories,
            theory_ids,
            None,
            errors,
        );
        validate_ref_list(
            &ctx,
            "related_projects",
            &project.related_projects,
            project_ids,
            Some(project.id.as_str()),
            errors,
        );
        validate_ref_list(
            &ctx,
            "related_roles",
            &project.related_roles,
            role_ids,
            None,
            errors,
        );
    }

    for role in &roles.roles {
        let ctx = format!("roles.json[{}]", role.id);
        validate_ref_list(
            &ctx,
            "related_theories",
            &role.related_theories,
            theory_ids,
            None,
            errors,
        );
        validate_ref_list(
            &ctx,
            "related_projects",
            &role.related_projects,
            project_ids,
            None,
            errors,
        );
        validate_ref_list(
            &ctx,
            "related_roles",
            &role.related_roles,
            role_ids,
            Some(role.id.as_str()),
            errors,
        );
    }
}

fn validate_tracks(
    ds: &TracksDataset,
    theory_ids: &HashSet<&str>,
    project_ids: &HashSet<&str>,
    role_ids: &HashSet<&str>,
    errors: &mut Vec<String>,
) {
    if ds.count != ds.tracks.len() {
        errors.push(format!(
            "tracks.json: count ({}) does not match tracks.len() ({})",
            ds.count,
            ds.tracks.len()
        ));
    }
    if ds.tracks.is_empty() {
        errors.push("tracks.json: 'tracks' must not be empty".to_string());
    }

    let mut seen_ids = HashSet::new();
    for track in &ds.tracks {
        let ctx = format!("tracks.json[{}]", track.id);
        require_non_empty(&ctx, "id", &track.id, errors);
        if !track.id.trim().is_empty() && !seen_ids.insert(track.id.clone()) {
            errors.push(format!("tracks.json: duplicate id '{}'", track.id));
        }

        for (field, val) in [
            ("title_zh", &track.title_zh),
            ("title_en", &track.title_en),
            ("summary_zh", &track.summary_zh),
            ("summary_en", &track.summary_en),
            ("audience_zh", &track.audience_zh),
            ("audience_en", &track.audience_en),
        ] {
            require_non_empty(&ctx, field, val, errors);
        }

        if track.steps.is_empty() {
            errors.push(format!("{ctx}: 'steps' must not be empty"));
        }
        let mut seen_step_theories = HashSet::new();
        for (idx, step) in track.steps.iter().enumerate() {
            let step_ctx = format!("{ctx}.steps[{idx}]");
            let tid = step.theory_id.trim();
            if tid.is_empty() {
                errors.push(format!("{step_ctx}: 'theory_id' must not be empty"));
            } else {
                if !seen_step_theories.insert(tid) {
                    errors.push(format!(
                        "{step_ctx}: duplicate theory_id '{tid}' in track steps"
                    ));
                }
                if !theory_ids.contains(tid) {
                    errors.push(format!("{step_ctx}: unknown theory_id '{tid}'"));
                }
            }
            require_non_empty(&step_ctx, "note_zh", &step.note_zh, errors);
            require_non_empty(&step_ctx, "note_en", &step.note_en, errors);
        }

        validate_ref_list(&ctx, "projects", &track.projects, project_ids, None, errors);
        validate_ref_list(&ctx, "roles", &track.roles, role_ids, None, errors);
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::time::{SystemTime, UNIX_EPOCH};

    fn make_temp_dir(name: &str) -> std::path::PathBuf {
        let nanos = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .expect("clock")
            .as_nanos();
        let dir = std::env::temp_dir().join(format!("yuzk_check_{name}_{nanos}"));
        fs::create_dir_all(&dir).expect("create temp dir");
        dir
    }

    fn write_valid_fixtures(dir: &Path) {
        fs::write(
            dir.join("theories.json"),
            r###"{
  "count": 1,
  "domains": [{"id": "agents", "zh": "Agent 编排", "en": "Agent Orchestration"}],
  "subtopics": [{"id": "harness", "zh": "Harness 工程", "en": "Harness Engineering"}],
  "mandatory_sections": ["理论简介", "作用域与核心作用"],
  "entries": [{
    "id": "sample-theory",
    "title_zh": "示例理论",
    "title_en": "Sample Theory",
    "domain": "agents",
    "domain_zh": "Agent 编排",
    "domain_en": "Agent Orchestration",
    "year": 2025,
    "published": "2025-05-01",
    "authors": "Alice",
    "org": "Example Lab",
    "summary_zh": "摘要",
    "summary_en": "Summary",
    "scope_zh": "作用域",
    "scope_en": "Scope",
    "impact_zh": "影响",
    "impact_en": "Impact",
    "paper_title": "Sample Paper",
    "paper_url": "https://arxiv.org/abs/2501.00001",
    "website_url": "",
    "repo_url": "",
    "tags": ["agents"],
    "citation_key": "alice2025sample",
    "subtopic": "harness",
    "citation_md": "Alice (2025). *Sample Paper*.",
    "citation_bibtex": "@article{alice2025sample,\n  title = {Sample Paper},\n  author = {Alice},\n  year = {2025}\n}",
    "read_minutes": 3,
    "source_path": "entries/agents/sample-theory.md",
    "sections": [
      {"heading": "理论简介", "content": "简介内容"},
      {"heading": "作用域与核心作用", "content": "作用内容"}
    ],
    "body_markdown": "## 理论简介\n\n简介内容\n\n## 作用域与核心作用\n\n作用内容"
  }]
}"###,
        )
        .expect("write theories");

        fs::write(
            dir.join("projects.json"),
            r#"{
  "count": 1,
  "categories": [{"id": "coding-agents", "zh": "编码代理", "en": "Coding Agents"}],
  "kinds": [{"id": "agent", "zh": "代理", "en": "Agent"}],
  "projects": [{
    "id": "demo-agent",
    "repo": "example/demo-agent",
    "url": "https://github.com/example/demo-agent",
    "category": "coding-agents",
    "kind": "agent",
    "stars": 1200,
    "language": "Rust",
    "license": "MIT",
    "pushed_at": "2026-01-15",
    "summary_zh": "简介",
    "summary_en": "Summary",
    "best_for_zh": "适合",
    "best_for_en": "Best for",
    "tags": ["cli"],
    "install_cmd": "cargo install demo-agent",
    "owner": "example",
    "name": "demo-agent",
    "category_zh": "编码代理",
    "category_en": "Coding Agents",
    "kind_zh": "代理",
    "kind_en": "Agent"
  }]
}"#,
        )
        .expect("write projects");

        fs::write(
            dir.join("roles.json"),
            r###"{
  "count": 1,
  "categories": [{"id": "engineering", "zh": "研发", "en": "Engineering"}],
  "mandatory_sections": ["角色定位", "核心准则"],
  "roles": [{
    "id": "code-reviewer",
    "name_zh": "代码评审",
    "name_en": "Code Reviewer",
    "category": "engineering",
    "category_zh": "研发",
    "category_en": "Engineering",
    "summary_zh": "摘要",
    "summary_en": "Summary",
    "tags": ["review"],
    "model_tier": "reasoning",
    "version": "1.0.0",
    "updated": "2026-01-01",
    "source_path": "roles/engineering/code-reviewer.md",
    "sections": [
      {"heading": "角色定位", "content": "定位"},
      {"heading": "核心准则", "content": "准则"}
    ],
    "prompt_markdown": "## 角色定位\n\n定位\n\n## 核心准则\n\n准则"
  }]
}"###,
        )
        .expect("write roles");

        fs::write(
            dir.join("tracks.json"),
            r#"{
  "count": 1,
  "tracks": [{
    "id": "starter-track",
    "title_zh": "示例路径",
    "title_en": "Starter Track",
    "summary_zh": "路径简介",
    "summary_en": "Track summary",
    "audience_zh": "工程师",
    "audience_en": "Engineers",
    "steps": [{
      "theory_id": "sample-theory",
      "note_zh": "起点",
      "note_en": "Starting point"
    }],
    "projects": ["demo-agent"],
    "roles": ["code-reviewer"]
  }]
}"#,
        )
        .expect("write tracks");

        fs::write(dir.join("chronicle-overrides.json"), r#"{"v2": {}}"#).expect("write overrides");
    }

    #[test]
    fn valid_datasets_pass() {
        let dir = make_temp_dir("valid");
        write_valid_fixtures(&dir);
        let summary = run(&dir).expect("expected valid fixtures to pass");
        assert_eq!(
            summary,
            ValidationSummary {
                theories: 1,
                projects: 1,
                roles: 1,
                tracks: 1,
            }
        );
        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn rejects_invalid_url_bibtex_tier_and_sections() {
        let dir = make_temp_dir("invalid");
        write_valid_fixtures(&dir);

        let bad_theories = fs::read_to_string(dir.join("theories.json"))
            .expect("read")
            .replace("https://arxiv.org/abs/2501.00001", "http://arxiv.org/bad")
            .replace("alice2025sample,", "wrongkey,");
        fs::write(dir.join("theories.json"), bad_theories).expect("write");

        let bad_roles = fs::read_to_string(dir.join("roles.json"))
            .expect("read")
            .replace("\"reasoning\"", "\"unknown-tier\"")
            .replace(
                "[\"角色定位\", \"核心准则\"]",
                "[\"核心准则\", \"角色定位\"]",
            );
        fs::write(dir.join("roles.json"), bad_roles).expect("write");

        let errs = run(&dir).expect_err("expected validation errors");
        let joined = errs.join("\n");
        assert!(joined.contains("https:// URL"), "{joined}");
        assert!(joined.contains("citation_bibtex key"), "{joined}");
        assert!(joined.contains("invalid model_tier"), "{joined}");
        assert!(joined.contains("expected section headings"), "{joined}");
        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn rejects_repo_mismatch_and_count_mismatch() {
        let dir = make_temp_dir("projects_bad");
        write_valid_fixtures(&dir);

        let bad_projects = fs::read_to_string(dir.join("projects.json"))
            .expect("read")
            .replace("\"count\": 1", "\"count\": 9")
            .replace(
                "https://github.com/example/demo-agent",
                "https://github.com/other/demo-agent",
            );
        fs::write(dir.join("projects.json"), bad_projects).expect("write");

        let errs = run(&dir).expect_err("expected project validation errors");
        let joined = errs.join("\n");
        assert!(joined.contains("does not match projects.len()"), "{joined}");
        assert!(joined.contains("does not match repo"), "{joined}");
        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn rejects_broken_or_self_cross_references_and_bad_tracks() {
        let dir = make_temp_dir("graph_bad");
        write_valid_fixtures(&dir);

        let bad_theories = fs::read_to_string(dir.join("theories.json"))
            .expect("read")
            .replace(
                "\"tags\": [\"agents\"],",
                "\"tags\": [\"agents\"],\n    \"related_theories\": [\"sample-theory\"],\n    \"related_projects\": [\"missing-project\"],\n    \"related_roles\": [\"missing-role\"],",
            );
        fs::write(dir.join("theories.json"), bad_theories).expect("write");

        let bad_tracks = fs::read_to_string(dir.join("tracks.json"))
            .expect("read")
            .replace("\"sample-theory\"", "\"nonexistent-theory\"")
            .replace("\"demo-agent\"", "\"ghost-repo\"");
        fs::write(dir.join("tracks.json"), bad_tracks).expect("write");

        let errs = run(&dir).expect_err("expected cross-reference errors");
        let joined = errs.join("\n");
        assert!(
            joined.contains("must not self-reference 'sample-theory'"),
            "{joined}"
        );
        assert!(
            joined.contains("references unknown ID 'missing-project'"),
            "{joined}"
        );
        assert!(
            joined.contains("references unknown ID 'missing-role'"),
            "{joined}"
        );
        assert!(
            joined.contains("unknown theory_id 'nonexistent-theory'"),
            "{joined}"
        );
        assert!(
            joined.contains("references unknown ID 'ghost-repo'"),
            "{joined}"
        );
        let _ = fs::remove_dir_all(&dir);
    }
}
