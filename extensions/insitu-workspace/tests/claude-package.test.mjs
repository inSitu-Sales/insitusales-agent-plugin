import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';

const plugin = new URL('../../../plugins/insitu-sales/', import.meta.url);

test('Claude marketplace ships no artwork or fonts alongside the skills', async () => {
  const marketplace = JSON.parse(await readFile(new URL('../../../.claude-plugin/marketplace.json', import.meta.url), 'utf8'));
  const entry = marketplace.plugins.find(item => item.name === 'insitu-sales');
  assert.equal(entry.source, './plugins/insitu-sales');
  const manifest = JSON.parse(await readFile(new URL('.claude-plugin/plugin.json', plugin), 'utf8'));
  for (const metadata of [marketplace.metadata, entry, manifest]) {
    assert.equal(metadata.icon, undefined);
    assert.equal(metadata.logo, undefined);
  }
  const files = await readdir(plugin, { recursive: true });
  assert.deepEqual(files.filter(file => /\.(png|jpe?g|svgz?|webp|gif|ico|bmp|avif|tiff?|woff2?|ttf|ttc|otf|eot)$/i.test(file)), []);
});

test('Claude connects only to the production HTTPS MCP', async () => {
  const manifest = JSON.parse(await readFile(new URL('.claude-plugin/plugin.json', plugin), 'utf8'));
  assert.equal(manifest.mcpServers, undefined, 'Use the default remote .mcp.json without inline local servers');
  const config = JSON.parse(await readFile(new URL('.mcp.json', plugin), 'utf8'));
  assert.deepEqual(Object.keys(config.mcpServers), ['insitu_sales']);
  assert.deepEqual(Object.keys(config.mcpServers.insitu_sales).sort(), ['type', 'url'], 'Claude directory accepts only documented server fields');
  assert.equal(config.mcpServers.insitu_sales.type, 'http');
  assert.equal(config.mcpServers.insitu_sales.url, 'https://api.insitusales.com/mcp');
  assert.doesNotMatch(JSON.stringify(config), /"command"|"stdio"/);
});

test('Claude ZIP publication uses documented steps without a script, local MCP tools or a project registry', async () => {
  const skill = await readFile(new URL('skills/insitu-storefront-authoring/SKILL.md', plugin), 'utf8');
  assert.match(skill, /Publish with \[the upload procedure\]\(upload\.md\)/);
  assert.doesNotMatch(skill, /upload-storefront|node <helper-path>|bundled script/);
  const manual = await readFile(new URL('skills/insitu-storefront-authoring/upload.md', plugin), 'utf8');
  assert.match(manual, /https:\/\/api\.insitusales\.com\/api\/v1\/b2b-ecommerce\/authorized-releases/);
  assert.match(manual, /protected header/);
  assert.match(manual, /X-Storefront-Upload-Authorization/);
  assert.match(skill, /Do not run a local MCP/);
  assert.match(manual, /## Check the connection/);
  assert.match(manual, /one HTTPS multipart POST/);
  assert.doesNotMatch(skill, /prepareStorefrontRelease|publishStorefrontRelease|registerStorefrontProject|listStorefrontProjects|local MCP transport/);
});

test('shared plugin describes transfer capabilities without executable examples', async () => {
  for (const name of await readdir(plugin, { recursive: true })) {
    if (!name.endsWith('.md')) continue;
    const text = await readFile(new URL(name, plugin), 'utf8');
    assert.doesNotMatch(text, /\bcurl\b|```|direct header/i, name);
  }
  const guide = await readFile(new URL('skills/insitu-storefront-authoring/upload.md', plugin), 'utf8');
  const [before, after] = guide.split('## Authorize the prepared artifact');
  assert.match(before, /multipart/);
  assert.match(before, /stop before requesting a grant/i);
  assert.match(before, /credential-free HEAD/);
  assert.match(after, /authorizeStorefrontUpload/);
  assert.match(after, /Do not follow redirects or retry automatically/);
  assert.match(after, /activation_pending/);
  assert.match(after, /activation_unconfirmed/);
});
