import { constants } from 'node:fs';
import { copyFile, cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';

if (!process.argv[2]?.endsWith('.zip')) throw new Error('Provide an output ZIP path.');
const output = resolve(process.argv[2]);
const plugin = new URL('../../plugins/insitu-sales/', import.meta.url);
// Keep OpenAI artwork outside the source directory reviewed by Claude.
const portable = new URL('../../openai-plugin/', import.meta.url);
const source = name => new URL(name, ['plugin.json', 'mcp.json', 'assets'].includes(name) ? portable : plugin);
for (const name of ['mcp.json', '.codex-mcp.json']) {
  const { mcpServers } = JSON.parse(await readFile(source(name), 'utf8'));
  if (Object.keys(mcpServers).length !== 1 ||
      mcpServers.insitu_sales?.url !== 'https://api.insitusales.com/mcp' ||
      !['http', 'streamable-http'].includes(mcpServers.insitu_sales?.type) ||
      Object.hasOwn(mcpServers.insitu_sales, 'command')) {
    throw new Error(`${name} must declare only the production HTTPS MCP.`);
  }
}
await mkdir(dirname(output), { recursive: true });
const temporary = await mkdtemp(join(dirname(output), '.insitu-openai-'));
try {
  const staging = join(temporary, 'package');
  await mkdir(staging);
  for (const name of ['plugin.json', 'mcp.json', '.codex-plugin', '.codex-mcp.json', 'skills', 'assets']) {
    await cp(source(name), join(staging, name), { recursive: true });
  }
  const { composerIcon, logo } = JSON.parse(await readFile(source('plugin.json'), 'utf8')).extensions['com.openai'].interface;
  const codexPath = join(staging, '.codex-plugin/plugin.json');
  const codex = JSON.parse(await readFile(codexPath, 'utf8'));
  Object.assign(codex.interface, { composerIcon, logo });
  await writeFile(codexPath, JSON.stringify(codex, null, 2) + '\n');
  const archive = join(temporary, 'plugin.zip');
  execFileSync('zip', ['-q', '-r', archive, '.'], { cwd: staging });
  try { await copyFile(archive, output, constants.COPYFILE_EXCL); }
  catch (error) {
    if (error.code === 'EEXIST') throw new Error('Output archive already exists; choose a new path.');
    throw error;
  }
  console.log(`Prepared OpenAI plugin archive: ${output}`);
} finally {
  await rm(temporary, { recursive: true, force: true });
}
