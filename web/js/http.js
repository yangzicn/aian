// 真实接口适配层（本地网关契约）。
// 官方埃安云端接口尚未接入；抓包完成后由伴生网关适配，App 只对接下面这套稳定契约。
// 详细字段见 docs/BRIDGE_API.md。

const DEFAULT_TIMEOUT = 12000;

function joinUrl(baseUrl, path) {
  return `${String(baseUrl).replace(/\/+$/, '')}${path}`;
}

async function parseJson(res) {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch (err) {
    throw new Error('接口返回了非 JSON 内容');
  }
}

function httpError(res, data) {
  const detail = data && (data.error || data.message || data.detail);
  if (res.status === 401 || res.status === 403) {
    return Object.assign(new Error(detail || '访问令牌无效或已过期'), { status: res.status });
  }
  if (res.status === 404) {
    return Object.assign(new Error(detail || '接口地址不存在，请检查网关路径'), { status: res.status });
  }
  if (res.status === 429) {
    return Object.assign(new Error(detail || '请求过于频繁，请稍后再试'), { status: res.status });
  }
  return Object.assign(new Error(detail || `接口返回错误（HTTP ${res.status}）`), { status: res.status });
}

export function createHttpBackend({ baseUrl, token, vin, fetchImpl } = {}) {
  const doFetch = fetchImpl || globalThis.fetch;
  if (typeof doFetch !== 'function') throw new Error('当前环境不支持网络请求');
  const base = String(baseUrl || '').replace(/\/+$/, '');
  const headers = {
    Accept: 'application/json',
    Authorization: `Bearer ${token || ''}`,
    'X-Aion-Vin': vin || '',
  };

  async function request(path, { method = 'GET', body, timeout = DEFAULT_TIMEOUT } = {}) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeout) : null;
    let res;
    try {
      res = await doFetch(joinUrl(base, path), {
        method,
        headers: { ...headers, ...(body ? { 'Content-Type': 'application/json' } : {}) },
        body: body ? JSON.stringify(body) : undefined,
        signal: controller ? controller.signal : undefined,
        cache: 'no-store',
      });
    } catch (err) {
      if (err && err.name === 'AbortError') throw new Error('请求超时，请检查网关是否在运行');
      throw new Error('无法连接接口，请检查地址、网络与网关状态');
    } finally {
      if (timer) clearTimeout(timer);
    }
    const data = await parseJson(res);
    if (!res.ok) throw httpError(res, data);
    if (data && data.ok === false) {
      throw Object.assign(new Error(data.message || data.error || '接口返回失败'), { status: res.status });
    }
    return data;
  }

  return {
    mode: 'live',
    async snapshot() {
      const data = await request('/api/v1/vehicle/status');
      const snapshot = data && data.data ? data.data : data;
      if (!snapshot || !snapshot.vehicle) throw new Error('网关返回缺少 vehicle 字段');
      return snapshot;
    },
    async command(name, payload = {}) {
      const data = await request('/api/v1/command', {
        method: 'POST',
        body: { vin, command: name, payload },
      });
      const result = data && data.data ? data.data : data;
      return {
        ok: result.ok !== false,
        message: result.message || '指令已发送',
        vehicle: result.vehicle || null,
        data: result,
      };
    },
    async health() {
      return request('/api/v1/health');
    },
  };
}
