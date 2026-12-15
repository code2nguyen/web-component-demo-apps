#!/usr/bin/env node
// Calls a tool of a stdio MCP server from the shell, for assisted trials whose agent
// host cannot attach the c2n MCP server as native tools. The server and its answers
// are the same; only the transport to the agent differs, so record that in ai.json.
//
//   node tools/mcp-call.mjs list                                  # tools and their input schemas
//   node tools/mcp-call.mjs search_components '{"query":"drawer"}'
//
// C2N_MCP_COMMAND overrides the server command (default: npx -y @c2n/mcp@<pinned>).
import { spawn } from 'node:child_process'

const [tool, rawArgs = '{}'] = process.argv.slice(2)
if (!tool) { console.error('Usage: mcp-call.mjs list | <tool> [json-arguments]'); process.exit(2) }
const command = (process.env.C2N_MCP_COMMAND ?? 'npx -y @c2n/mcp@1.0.37').split(' ')
const server = spawn(command[0], command.slice(1), { stdio: ['pipe', 'pipe', 'inherit'] })
let buffer = ''
const pending = new Map()
server.stdout.on('data', chunk => {
  buffer += chunk
  let line
  while ((line = buffer.indexOf('\n')) >= 0) {
    const text = buffer.slice(0, line).trim()
    buffer = buffer.slice(line + 1)
    if (!text) continue
    const message = JSON.parse(text)
    if (message.id !== undefined && pending.has(message.id)) { pending.get(message.id)(message); pending.delete(message.id) }
  }
})
let next = 1
const request = (method, params) => new Promise(resolve => {
  const id = next++
  pending.set(id, resolve)
  server.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`)
})
const timer = setTimeout(() => { console.error('MCP server did not answer within 120 s'); server.kill(); process.exit(1) }, 120000)
try {
  const init = await request('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'c2n-benchmark-mcp-call', version: '1' } })
  if (init.error) throw new Error(init.error.message)
  server.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' })}\n`)
  const response = tool === 'list' ? await request('tools/list', {}) : await request('tools/call', { name: tool, arguments: JSON.parse(rawArgs) })
  if (response.error) throw new Error(response.error.message)
  if (tool === 'list') for (const t of response.result.tools) console.log(`${t.name}: ${t.description?.split('\n')[0] ?? ''}\n  input: ${JSON.stringify(t.inputSchema?.properties ?? {})}`)
  else for (const part of response.result.content ?? []) console.log(part.type === 'text' ? part.text : JSON.stringify(part))
  if (response.result?.isError) process.exitCode = 1
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
} finally {
  clearTimeout(timer)
  server.kill()
}
