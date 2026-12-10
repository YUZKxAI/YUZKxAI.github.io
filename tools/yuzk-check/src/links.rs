use std::collections::{BTreeMap, BTreeSet};
use std::fs;
use std::path::Path;
use std::sync::Arc;
use std::time::Duration;

use reqwest::header::{RANGE, USER_AGENT};
use reqwest::{Client, StatusCode};
use serde::{Deserialize, Serialize};
use tokio::sync::Semaphore;
use tokio::task::JoinSet;
use url::Url;

const BROWSER_USER_AGENT: &str = "Mozilla/5.0 (compatible; YUZK-LinkAudit/0.1; +https://yuzk.ai)";

const BOT_PROTECTED_HOSTS: &[&str] = &[
    "openai.com",
    "anthropic.com",
    "dl.acm.org",
    "nature.com",
    "science.org",
    "ieee.org",
    "springer.com",
    "medium.com",
    "research.google",
    "deepmind.google",
    "x.ai",
];

#[derive(Debug, Deserialize)]
struct TheoriesFile {
    entries: Vec<TheoryLinks>,
}

#[derive(Debug, Deserialize)]
struct TheoryLinks {
    id: String,
    paper_url: String,
    #[serde(default)]
    website_url: String,
    #[serde(default)]
    repo_url: String,
}

#[derive(Debug, Deserialize)]
struct ProjectsFile {
    projects: Vec<ProjectLinks>,
}

#[derive(Debug, Deserialize)]
struct ProjectLinks {
    id: String,
    url: String,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum LinkOutcome {
    Ok,
    Warn,
    Broken,
}

#[derive(Debug, Clone, Serialize)]
pub struct LinkResult {
    pub url: String,
    pub outcome: LinkOutcome,
    pub status: Option<u16>,
    pub error: Option<String>,
    pub refs: Vec<String>,
}

#[derive(Debug, Serialize)]
pub struct LinkAuditReport {
    pub checked: usize,
    pub ok: usize,
    pub warn: usize,
    pub broken: usize,
    pub results: Vec<LinkResult>,
}

/// Collect unique external URLs from theories/projects and probe them concurrently.
pub async fn run(
    data_dir: &Path,
    concurrency: usize,
    timeout_secs: u64,
    json_out: Option<&Path>,
) -> Result<LinkAuditReport, String> {
    let targets = collect_targets(data_dir)?;
    let client = Client::builder()
        .timeout(Duration::from_secs(timeout_secs))
        .redirect(reqwest::redirect::Policy::limited(8))
        .build()
        .map_err(|err| format!("failed to build HTTP client: {err}"))?;

    let semaphore = Arc::new(Semaphore::new(concurrency.max(1)));
    let mut tasks = JoinSet::new();

    for (url, refs) in targets {
        let client = client.clone();
        let permit_pool = Arc::clone(&semaphore);
        tasks.spawn(async move {
            let _permit = permit_pool
                .acquire_owned()
                .await
                .expect("semaphore should stay open");
            probe_url(&client, &url, refs).await
        });
    }

    let mut results = Vec::new();
    while let Some(joined) = tasks.join_next().await {
        match joined {
            Ok(result) => results.push(result),
            Err(err) => return Err(format!("probe task panicked: {err}")),
        }
    }

    results.sort_by(|a, b| a.url.cmp(&b.url));

    let ok = results
        .iter()
        .filter(|r| r.outcome == LinkOutcome::Ok)
        .count();
    let warn = results
        .iter()
        .filter(|r| r.outcome == LinkOutcome::Warn)
        .count();
    let broken = results
        .iter()
        .filter(|r| r.outcome == LinkOutcome::Broken)
        .count();

    for item in results.iter().filter(|r| r.outcome != LinkOutcome::Ok) {
        let tag = match item.outcome {
            LinkOutcome::Warn => "WARN",
            LinkOutcome::Broken => "BROKEN",
            LinkOutcome::Ok => "OK",
        };
        let detail = item
            .status
            .map(|s| format!("HTTP {s}"))
            .or_else(|| item.error.clone())
            .unwrap_or_else(|| "unknown error".to_string());
        eprintln!(
            "[{tag}] {} ({detail}) <- {}",
            item.url,
            item.refs.join(", ")
        );
    }

    let report = LinkAuditReport {
        checked: results.len(),
        ok,
        warn,
        broken,
        results,
    };

    if let Some(out_path) = json_out {
        if let Some(parent) = out_path.parent() {
            fs::create_dir_all(parent)
                .map_err(|err| format!("failed to create {}: {err}", parent.display()))?;
        }
        let body = serde_json::to_string_pretty(&report)
            .map_err(|err| format!("failed to serialize link report: {err}"))?;
        fs::write(out_path, format!("{body}\n"))
            .map_err(|err| format!("failed to write {}: {err}", out_path.display()))?;
    }

    Ok(report)
}

fn collect_targets(data_dir: &Path) -> Result<BTreeMap<String, Vec<String>>, String> {
    let mut map: BTreeMap<String, BTreeSet<String>> = BTreeMap::new();

    let theories_raw = fs::read_to_string(data_dir.join("theories.json"))
        .map_err(|err| format!("failed to read theories.json: {err}"))?;
    let theories: TheoriesFile = serde_json::from_str(&theories_raw)
        .map_err(|err| format!("invalid theories.json: {err}"))?;

    for entry in theories.entries {
        let ref_id = format!("theories:{}", entry.id);
        for url in [entry.paper_url, entry.website_url, entry.repo_url] {
            let trimmed = url.trim();
            if !trimmed.is_empty() {
                map.entry(trimmed.to_string())
                    .or_default()
                    .insert(ref_id.clone());
            }
        }
    }

    let projects_raw = fs::read_to_string(data_dir.join("projects.json"))
        .map_err(|err| format!("failed to read projects.json: {err}"))?;
    let projects: ProjectsFile = serde_json::from_str(&projects_raw)
        .map_err(|err| format!("invalid projects.json: {err}"))?;

    for project in projects.projects {
        let trimmed = project.url.trim();
        if !trimmed.is_empty() {
            map.entry(trimmed.to_string())
                .or_default()
                .insert(format!("projects:{}", project.id));
        }
    }

    Ok(map
        .into_iter()
        .map(|(url, refs)| (url, refs.into_iter().collect()))
        .collect())
}

async fn probe_url(client: &Client, url: &str, refs: Vec<String>) -> LinkResult {
    let head_res = client
        .head(url)
        .header(USER_AGENT, BROWSER_USER_AGENT)
        .send()
        .await;

    let final_res = match head_res {
        Ok(resp) if should_retry_with_get(resp.status()) => {
            client
                .get(url)
                .header(USER_AGENT, BROWSER_USER_AGENT)
                .header(RANGE, "bytes=0-0")
                .send()
                .await
        }
        Err(_) => {
            client
                .get(url)
                .header(USER_AGENT, BROWSER_USER_AGENT)
                .header(RANGE, "bytes=0-0")
                .send()
                .await
        }
        other => other,
    };

    match final_res {
        Ok(resp) => {
            let status = resp.status();
            let outcome = classify_status(url, status);
            let error = if outcome == LinkOutcome::Ok {
                None
            } else {
                Some(format!("HTTP {}", status.as_u16()))
            };
            LinkResult {
                url: url.to_string(),
                outcome,
                status: Some(status.as_u16()),
                error,
                refs,
            }
        }
        Err(err) => LinkResult {
            url: url.to_string(),
            outcome: LinkOutcome::Broken,
            status: None,
            error: Some(err.to_string()),
            refs,
        },
    }
}

fn should_retry_with_get(status: StatusCode) -> bool {
    matches!(
        status,
        StatusCode::BAD_REQUEST
            | StatusCode::FORBIDDEN
            | StatusCode::METHOD_NOT_ALLOWED
            | StatusCode::NOT_IMPLEMENTED
    )
}

fn is_bot_protected_host(url: &str) -> bool {
    let Ok(parsed) = Url::parse(url) else {
        return false;
    };
    let Some(host) = parsed.host_str() else {
        return false;
    };
    let lower = host.to_ascii_lowercase();
    BOT_PROTECTED_HOSTS
        .iter()
        .any(|known| lower == *known || lower.ends_with(&format!(".{known}")))
}

fn is_arxiv_host(url: &str) -> bool {
    let Ok(parsed) = Url::parse(url) else {
        return false;
    };
    parsed
        .host_str()
        .map(|h| {
            let lower = h.to_ascii_lowercase();
            lower == "arxiv.org" || lower.ends_with(".arxiv.org")
        })
        .unwrap_or(false)
}

fn classify_status(url: &str, status: StatusCode) -> LinkOutcome {
    if status.is_success() || status.is_redirection() {
        return LinkOutcome::Ok;
    }
    if status == StatusCode::TOO_MANY_REQUESTS {
        return LinkOutcome::Warn;
    }
    if status == StatusCode::FORBIDDEN && (is_bot_protected_host(url) || is_arxiv_host(url)) {
        return LinkOutcome::Warn;
    }
    LinkOutcome::Broken
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn classifies_statuses_correctly() {
        assert_eq!(
            classify_status("https://github.com/org/repo", StatusCode::OK),
            LinkOutcome::Ok
        );
        assert_eq!(
            classify_status("https://github.com/org/repo", StatusCode::MOVED_PERMANENTLY),
            LinkOutcome::Ok
        );
        assert_eq!(
            classify_status(
                "https://www.anthropic.com/research/building-effective-agents",
                StatusCode::FORBIDDEN
            ),
            LinkOutcome::Warn
        );
        assert_eq!(
            classify_status(
                "https://arxiv.org/abs/2501.00001",
                StatusCode::TOO_MANY_REQUESTS
            ),
            LinkOutcome::Warn
        );
        assert_eq!(
            classify_status("https://github.com/missing/repo", StatusCode::NOT_FOUND),
            LinkOutcome::Broken
        );
        assert_eq!(
            classify_status("https://example.com/private", StatusCode::FORBIDDEN),
            LinkOutcome::Broken
        );
    }
}
