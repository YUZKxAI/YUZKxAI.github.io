import type { AgentRole } from '../types/content';

export type ExportFormat = 'markdown' | 'skill' | 'agents-md' | 'mdc' | 'json' | 'yaml';

function yamlQuote(value: string): string {
  return `"${String(value).replaceAll('\\', '\\\\').replaceAll('"', '\\"')}"`;
}

export function buildSkillMarkdown(role: AgentRole): string {
  const description = `${role.summary_en} (${role.summary_zh})`;
  return [
    '---',
    `name: ${role.id}`,
    `description: ${yamlQuote(description)}`,
    'metadata:',
    `  version: ${yamlQuote(role.version)}`,
    `  category: ${yamlQuote(role.category)}`,
    `  model_tier: ${yamlQuote(role.model_tier)}`,
    `  source: ${yamlQuote(`https://yuzk.ai/agents/?role=${encodeURIComponent(role.id)}`)}`,
    '---',
    '',
    `# ${role.name_en} (${role.name_zh})`,
    '',
    role.prompt_markdown.trim(),
    '',
  ].join('\n');
}

export function buildAgentsMdBlock(role: AgentRole): string {
  return [
    `<!-- YUZK.AI Agent Role: ${role.id} v${role.version} (https://yuzk.ai/agents/?role=${encodeURIComponent(role.id)}) -->`,
    `# ${role.name_en} / ${role.name_zh}`,
    '',
    `> ${role.summary_en}`,
    `> ${role.summary_zh}`,
    '',
    role.prompt_markdown.trim(),
    '',
  ].join('\n');
}

export function buildRoleExportPayload(
  role: AgentRole,
  format: ExportFormat,
  forDownload: boolean
): string {
  if (format === 'skill') {
    return buildSkillMarkdown(role);
  }

  if (format === 'agents-md') {
    return buildAgentsMdBlock(role);
  }

  if (format === 'markdown') {
    if (!forDownload) return role.prompt_markdown;
    return [
      '---',
      `id: ${role.id}`,
      `name_zh: ${role.name_zh}`,
      `name_en: ${role.name_en}`,
      `category: ${role.category}`,
      `category_zh: ${role.category_zh}`,
      `category_en: ${role.category_en}`,
      `summary_zh: ${role.summary_zh}`,
      `summary_en: ${role.summary_en}`,
      `tags: [${role.tags.join(', ')}]`,
      `model_tier: ${role.model_tier}`,
      `version: ${role.version}`,
      `updated: ${role.updated}`,
      '---',
      '',
      role.prompt_markdown,
      '',
    ].join('\n');
  }

  if (format === 'mdc') {
    return [
      '---',
      `description: ${role.name_en} (${role.name_zh}) — ${role.summary_en}`,
      'globs:',
      'alwaysApply: false',
      '---',
      '',
      `# ${role.name_zh} / ${role.name_en}`,
      '',
      role.prompt_markdown,
      '',
    ].join('\n');
  }

  if (format === 'json') {
    const sections = role.sections.reduce<Record<string, string>>((acc, sec) => {
      acc[sec.heading] = sec.content;
      return acc;
    }, {});
    return JSON.stringify(
      {
        id: role.id,
        name: { zh: role.name_zh, en: role.name_en },
        category: { id: role.category, zh: role.category_zh, en: role.category_en },
        summary: { zh: role.summary_zh, en: role.summary_en },
        model_tier: role.model_tier,
        version: role.version,
        updated: role.updated,
        tags: role.tags,
        sections,
        system_prompt: role.prompt_markdown,
      },
      null,
      2
    );
  }

  const indentedPrompt = role.prompt_markdown
    .split('\n')
    .map((line) => (line ? `  ${line}` : ''))
    .join('\n');

  return [
    `id: ${role.id}`,
    'name:',
    `  zh: ${yamlQuote(role.name_zh)}`,
    `  en: ${yamlQuote(role.name_en)}`,
    'category:',
    `  id: ${role.category}`,
    `  zh: ${yamlQuote(role.category_zh)}`,
    `  en: ${yamlQuote(role.category_en)}`,
    `model_tier: ${role.model_tier}`,
    `version: ${yamlQuote(role.version)}`,
    `updated: ${yamlQuote(role.updated)}`,
    `tags: [${role.tags.join(', ')}]`,
    'summary:',
    `  zh: ${yamlQuote(role.summary_zh)}`,
    `  en: ${yamlQuote(role.summary_en)}`,
    'system_prompt: |',
    indentedPrompt,
  ].join('\n');
}
