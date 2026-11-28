import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const host = '127.0.0.1';
const port = Number(process.env.CAREER_WORKBENCH_PORT || 4317);
const localOrigin = `http://${host}:${port}`;
const ollamaOrigin = 'http://127.0.0.1:11434';
const assets = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/index.html', ['index.html', 'text/html; charset=utf-8']],
  ['/styles.css', ['styles.css', 'text/css; charset=utf-8']],
  ...['store.js', 'demo-data.js', 'analysis.js', 'jd-samples.js', 'journey.js', 'views.js', 'app.js'].map(file => ['/' + file, [file, 'text/javascript; charset=utf-8']]),
]);

function send(response, status, data, type = 'application/json; charset=utf-8') {
  response.writeHead(status, { 'Content-Type': type });
  response.end(type.startsWith('application/json') ? JSON.stringify(data) : data);
}

async function ollama(path, options = {}, timeout = 4500) {
  let response;
  try {
    response = await fetch(ollamaOrigin + path, {
      ...options, signal: AbortSignal.timeout(timeout), redirect: 'error',
    });
  } catch (error) {
    throw new Error(error.name === 'TimeoutError' && path === '/api/chat'
      ? '本机模型回应超时，请重试或切换到离线规则'
      : '无法连接本机 Ollama，请确认它正在运行');
  }
  const data = await response.json();
  if (!response.ok) throw new Error(path === '/api/chat' ? '本机模型生成失败，请检查模型状态' : '无法读取本机模型列表');
  return data;
}

async function listModels() {
  const data = await ollama('/api/tags');
  return (Array.isArray(data.models) ? data.models : [])
    .filter(model => typeof model?.name === 'string' && !/(?:[-:]cloud)(?:$|:)/i.test(model.name)
      && !model.remote_host && !model.remote_model && !model.details?.remote_host && !model.details?.remote_model)
    .map(model => model.name);
}

async function readJson(request) {
  const parts = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size <= 2 * 1024 * 1024) parts.push(chunk);
  }
  if (size > 2 * 1024 * 1024) throw new Error('提交的分析材料超过 2 MB');
  try { return JSON.parse(Buffer.concat(parts).toString('utf8')); }
  catch { throw new Error('请求格式错误'); }
}

async function readAsset(path, file) {
  if (path === '/jd-samples.js') {
    try { return await readFile(new URL('./dist/jd-samples.local.js', import.meta.url)); }
    catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
  return readFile(new URL('./dist/' + file, import.meta.url));
}

const server = createServer(async (request, response) => {
  response.setHeader('Cache-Control', 'no-store');
  response.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'");
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Referrer-Policy', 'no-referrer');
  if (request.headers.host !== `${host}:${port}` || (request.headers.origin && request.headers.origin !== localOrigin)) {
    return send(response, 403, { error: '请从工作台的本机地址打开' });
  }
  const path = new URL(request.url, localOrigin).pathname;
  const method = request.method;
  try {
    if (method === 'GET' && path === '/api/model/list') {
      return send(response, 200, { models: await listModels() });
    }
    if (method === 'POST' && path === '/api/model/chat') {
      if (request.headers.origin !== localOrigin || !request.headers['content-type']?.startsWith('application/json')) {
        return send(response, 403, { error: '请求来源无效' });
      }
      const input = await readJson(request);
      if (typeof input?.model !== 'string' || !Array.isArray(input.messages)
        || input.messages.length !== 2 || !input.messages.every((entry, index) =>
          entry?.role === ['system', 'user'][index] && typeof entry.content === 'string')) {
        return send(response, 400, { error: '无效的模型分析参数' });
      }
      if (!(await listModels()).includes(input.model)) {
        return send(response, 400, { error: '所选模型不在本机列表中，请重新选择或切换到离线规则' });
      }
      const result = await ollama('/api/chat', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: input.model, messages: input.messages, format: 'json', stream: false,
          options: { temperature: 0.2 } }),
      }, 120000);
      if (typeof result.message?.content !== 'string') throw new Error('本机模型未返回正文');
      return send(response, 200, { content: result.message.content });
    }
    const asset = assets.get(path);
    if (asset && (method === 'GET' || method === 'HEAD')) {
      return send(response, 200, method === 'HEAD' ? '' : await readAsset(path, asset[0]), asset[1]);
    }
    return send(response, 404, { error: '页面不存在' });
  } catch (error) {
    return send(response, path.startsWith('/api/model/') ? 502 : 500, { error: error.message });
  }
});

server.listen(port, host, () => console.log(`求职工作台 · ${localOrigin}/`));
