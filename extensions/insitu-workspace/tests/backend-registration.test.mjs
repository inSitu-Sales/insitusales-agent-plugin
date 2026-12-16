import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { join } from 'node:path';
import extension from '../server/workspace.cjs';

test('backend registration preserves legacy tools, scopes display results, and obeys the feature flag', async (t) => {
  const backendUrl = process.env.INSITU_BACKEND_ROOT
    ? new URL(`file://${process.env.INSITU_BACKEND_ROOT}/mcp/graphql-mcp.http.js`)
    : new URL('../../../../st_backend_insitusales_b2bportal/mcp/graphql-mcp.http.js', import.meta.url);
  let source;
  try { source = await readFile(backendUrl, 'utf8'); }
  catch (error) { if (error.code === 'ENOENT') { t.skip('Backend checkout is not present; set INSITU_BACKEND_ROOT to test integration.'); return; } throw error; }
  const start = source.indexOf('function createMcpServer(options = {}) {');
  const end = source.indexOf('// Validate that a session ID', start);
  assert.ok(start >= 0 && end > start);
  let graphqlCalls = 0;
  class FakeServer {
    constructor(identity, options) { this.options = options; this.handlers = new Map(); }
    setRequestHandler(schema, callback) { this.handlers.set(schema, callback); }
  }
  function make(enabled) {
    const context = {
      process: { env: { MCP_WORKSPACE_EXTENSION_ENABLED: String(enabled) } },
      McpError: class extends Error {},
      Server: FakeServer, readFileSync: () => '<!doctype html><html lang="en"><title>Workspace</title></html>', join, __dirname: '/mcp',
      createWorkspaceExtension: extension.createWorkspaceExtension,
      isPublicationUser: claims => claims.type === '2', storefrontQueries: {}, storefrontMutations: {}, storefrontActions: {}, storefrontTools: new Set(), skinCatalog: { tools: [] },
      DEFAULT_ALLOWED_QUERY_FIELDS: ['getAllCustomer'], DEFAULT_ALLOWED_MUTATION_FIELDS: ['createOrUpdateOrder'], DEFAULT_ALLOWED_OPERATION_TYPES: ['query', 'mutation'],
      schema: {}, MCP_NAME: 'test', MCP_VERSION: '1', MCP_SERVER_INSTRUCTIONS: 'test', MCP_SALES_INSTRUCTIONS: 'sales',
      ListToolsRequestSchema: 'list', CallToolRequestSchema: 'call', ListResourcesRequestSchema: 'resources', ReadResourceRequestSchema: 'read',
      buildToolRegistry: () => ({ tools: [{ name: 'graphql_query_getAllCustomer' }, { name: 'graphql_mutation_createOrUpdateOrder' }], buildOperation: () => { graphqlCalls++; throw new Error('legacy-dispatch-reached'); } }),
      createApolloClient: () => ({}), toolError: (error) => ({ isError: true, content: [{ type: 'text', text: error.message }] })
    };
    const createServer = vm.runInNewContext(`(${source.slice(start, end).trim()})`, context);
    return options => createServer({
      ...options,
      requestContext: {
        requestId: 'fixture-request', durationMs: () => 0,
        stage() {}, fail() {}, errorData: () => ({}), run: action => action(),
      },
    });
  }
  const disabled = make(false)({ transportAuthToken: 'account-one' });
  assert.equal((await disabled.handlers.get('list')()).tools.length, 2);
  assert.equal(disabled.handlers.has('resources'), false);
  const a = make(true)({ claims: { company_id: 1, type: '2' } });
  const b = make(true)({ claims: { company_id: 2, type: '3' } });
  assert.equal(a.options.instructions, 'test');
  assert.equal(b.options.instructions, 'sales');
  const mobileTools = (await b.handlers.get('list')()).tools;
  const directory = mobileTools.find(tool => tool.name === extension.TOOL_NAME);
  assert.doesNotMatch(directory.description, /B2B|storefront|ZIP/);
  const uri = directory._meta.ui.resourceUri;
  assert.notEqual(uri, extension.RESOURCE_URI);
  const result = await b.handlers.get('read')({ params: { uri } });
  assert.match(result.contents[0].text, /data-storefront="disabled"/);
  await assert.rejects(b.handlers.get('read')({ params: { uri: extension.RESOURCE_URI } }));
  assert.equal((await a.handlers.get('list')()).tools.length, 3);
  assert.equal((await a.handlers.get('resources')()).resources[0].uri, extension.RESOURCE_URI);
  const request = { params: { name: 'openInSituPromptDirectory', arguments: {} } };
  assert.equal((await a.handlers.get('call')(request)).structuredContent.scope.companyId, '1');
  assert.equal((await b.handlers.get('call')(request)).structuredContent.scope.companyId, '2');
  assert.equal(graphqlCalls, 0);
  const legacy = await a.handlers.get('call')({ params: { name: 'graphql_query_getAllCustomer', arguments: {} } });
  assert.equal(graphqlCalls, 1);
  assert.match(legacy.content[0].text, /legacy-dispatch-reached/);
});
