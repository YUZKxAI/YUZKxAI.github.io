mod links;
mod validate;

use std::path::PathBuf;
use std::process::ExitCode;

use clap::{Parser, Subcommand};

#[derive(Parser, Debug)]
#[command(
    name = "yuzk-check",
    version,
    about = "Dataset schema validator and concurrent external link auditor for YUZK.AI"
)]
struct Cli {
    #[command(subcommand)]
    command: Commands,
}

#[derive(Subcommand, Debug)]
enum Commands {
    /// Validate theories.json, projects.json, roles.json, and chronicle-overrides.json
    Validate {
        /// Path to the data directory
        #[arg(long, default_value = "src/data")]
        data_dir: PathBuf,
    },
    /// Concurrently audit external URLs across theories.json and projects.json
    Links {
        /// Path to the data directory
        #[arg(long, default_value = "src/data")]
        data_dir: PathBuf,
        /// Maximum concurrent HTTP requests
        #[arg(long, default_value_t = 16)]
        concurrency: usize,
        /// Per-request timeout in seconds
        #[arg(long, default_value_t = 15)]
        timeout: u64,
        /// Optional path to write JSON audit report
        #[arg(long)]
        json_out: Option<PathBuf>,
        /// Exit 0 even if broken links are detected
        #[arg(long, default_value_t = false)]
        no_fail: bool,
    },
}

#[tokio::main]
async fn main() -> ExitCode {
    let cli = Cli::parse();

    match cli.command {
        Commands::Validate { data_dir } => match validate::run(&data_dir) {
            Ok(summary) => {
                println!(
                    "Schema validation passed: {} theories, {} projects, {} roles, {} tracks.",
                    summary.theories, summary.projects, summary.roles, summary.tracks
                );
                ExitCode::SUCCESS
            }
            Err(errors) => {
                eprintln!("Schema validation failed with {} error(s):", errors.len());
                for err in errors {
                    eprintln!("  - {err}");
                }
                ExitCode::FAILURE
            }
        },
        Commands::Links {
            data_dir,
            concurrency,
            timeout,
            json_out,
            no_fail,
        } => match links::run(&data_dir, concurrency, timeout, json_out.as_deref()).await {
            Ok(report) => {
                println!(
                    "Link audit finished: checked={}, ok={}, warn={}, broken={}",
                    report.checked, report.ok, report.warn, report.broken
                );
                if report.broken > 0 && !no_fail {
                    ExitCode::FAILURE
                } else {
                    ExitCode::SUCCESS
                }
            }
            Err(err) => {
                eprintln!("Link audit failed: {err}");
                ExitCode::FAILURE
            }
        },
    }
}
