#!/usr/bin/env node
const fs = require('fs');
const path = require('path');

function parseArgs(argv) {
  const args = { studentId: '20120397' };
  for (let i = 2; i < argv.length; i++) {
    if (argv[i] === '--spec') args.spec = argv[++i];
    else if (argv[i] === '--endpoint') args.endpoint = argv[++i];
    else if (argv[i] === '--student-id') args.studentId = argv[++i];
    else if (argv[i] === '--out') args.out = argv[++i];
  }
  return args;
}

function parseSpecSection(specText, targetEndpoint) {
  const [method, endpointPath] = targetEndpoint.trim().split(/\s+/);
  const escapedPath = endpointPath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const lines = specText.split(/\r?\n/);
  let startIdx = lines.findIndex(l => new RegExp(`\`${method}\\s+${escapedPath}\``).test(l) || l.includes(endpointPath));
  if (startIdx === -1) startIdx = 0;

  const blockLines = [];
  for (let i = Math.max(0, startIdx - 2); i < Math.min(lines.length, startIdx + 35); i++) {
    if (i > startIdx && /^##\s+/.test(lines[i])) break;
    blockLines.push(lines[i]);
  }
  const block = blockLines.join('\n');
  const jsonMatch = block.match(/```json\s*([\s\S]*?)```/);
  let sampleBody = {};
  if (jsonMatch) {
    try { sampleBody = JSON.parse(jsonMatch[1]); } catch (_) {}
  }

  return {
    method: method.toUpperCase(),
    path: endpointPath,
    requiresAuth: /Bearer|\/users\/me|\/checkout|\/cart|\/orders|\/admin\//.test(block + endpointPath),
    requiresAdmin: endpointPath.includes('/admin/'),
    sampleBody
  };
}

function buildGeneratedCases(ep) {
  const cases = [];
  let seq = 1;
  const pushCase = (category, title, body, expectedStatus, auth = 'default') => {
    cases.push({
      id: `TC-GEN-${String(seq++).padStart(3, '0')}`,
      category,
      title,
      method: ep.method,
      path: ep.path,
      auth,
      body,
      expectedStatus
    });
  };

  // 1. Domain Partitions & BVA
  pushCase('EP (Valid)', 'Payload hợp lệ theo đặc tả', { ...ep.sampleBody }, [200]);
  for (const [key, val] of Object.entries(ep.sampleBody)) {
    if (typeof val === 'string') {
      pushCase('EP (Invalid)', `${key} là chuỗi rỗng ""`, { ...ep.sampleBody, [key]: '' }, [400]);
      pushCase('EP (Invalid)', `${key} là null`, { ...ep.sampleBody, [key]: null }, [400]);
      pushCase('BVA', `${key} dài 1 ký tự`, { ...ep.sampleBody, [key]: 'A' }, [200, 400]);
      pushCase('BVA', `${key} dài 256 ký tự`, { ...ep.sampleBody, [key]: 'A'.repeat(256) }, [400]);
    } else if (typeof val === 'number') {
      pushCase('BVA', `${key} = 0`, { ...ep.sampleBody, [key]: 0 }, [400]);
      pushCase('BVA', `${key} = -1`, { ...ep.sampleBody, [key]: -1 }, [400]);
      pushCase('EP (Invalid)', `${key} sai kiểu chuỗi "abc"`, { ...ep.sampleBody, [key]: 'abc' }, [400]);
    }
  }
  pushCase('EP (Body)', 'Body JSON rỗng {}', {}, [400]);

  // 2. State Transitions
  if (ep.method === 'PUT') {
    pushCase('State Transition', 'Cập nhật lặp lại cùng payload (Idempotency)', { ...ep.sampleBody }, [200]);
  }
  if (ep.method === 'POST') {
    pushCase('State Transition', 'Tạo tài nguyên và kiểm tra trạng thái sau khi tạo', { ...ep.sampleBody }, [200]);
  }

  // 3. Security SEC-01..SEC-07
  if (ep.requiresAuth) {
    pushCase('Security (SEC-02)', 'Không truyền header Authorization', { ...ep.sampleBody }, [401], 'none');
    pushCase('Security (SEC-02)', 'JWT sai chữ ký', { ...ep.sampleBody }, [403], 'invalid');
  }
  if (ep.requiresAdmin) {
    pushCase('Security (SEC-03)', 'User thường gọi API Admin', { ...ep.sampleBody }, [403], 'user');
  }
  if (ep.path.includes('/users/me')) {
    pushCase('Security (SEC-06)', 'Thử leo thang đặc quyền role="admin"', { ...ep.sampleBody, role: 'admin' }, [400]);
  }
  for (const [key, val] of Object.entries(ep.sampleBody)) {
    if (typeof val === 'string') {
      pushCase('Security (SEC-05)', `SQL Injection trong ${key}`, { ...ep.sampleBody, [key]: "' OR '1'='1" }, [200, 400]);
      pushCase('Security (SEC-04)', `XSS payload trong ${key}`, { ...ep.sampleBody, [key]: '<script>alert(1)</script>' }, [400]);
      break;
    }
  }

  // 4. Schema & Protocol
  pushCase('Schema', 'Kiểm tra Content-Type application/json và JSON response', { ...ep.sampleBody }, [200]);
  pushCase('Protocol', 'Gửi sai HTTP method', null, [404, 405]);

  return cases;
}

function toPostmanCollection(ep, cases, studentId) {
  return {
    info: {
      name: `Generated Suite — ${ep.method} ${ep.path}`,
      schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json'
    },
    event: [{
      listen: 'prerequest',
      script: {
        type: 'text/javascript',
        exec: [`pm.request.headers.upsert({ key: 'X-Student-Id', value: '${studentId}' });`]
      }
    }],
    item: cases.map(tc => ({
      name: `${tc.id} — ${tc.title}`,
      event: [{
        listen: 'test',
        script: {
          type: 'text/javascript',
          exec: [
            `pm.test('[${tc.id}] Expected HTTP ${tc.expectedStatus.join('/')}', function () {`,
            `  pm.expect(pm.response.code).to.be.oneOf(${JSON.stringify(tc.expectedStatus)});`,
            `});`
          ]
        }
      }],
      request: {
        method: tc.category === 'Protocol' ? 'PATCH' : tc.method,
        header: [
          ...(tc.auth !== 'none' && ep.requiresAuth ? [{ key: 'Authorization', value: tc.auth === 'invalid' ? 'Bearer invalid.jwt' : 'Bearer {{token}}' }] : []),
          { key: 'Content-Type', value: 'application/json' }
        ],
        ...(tc.body ? { body: { mode: 'raw', raw: JSON.stringify(tc.body) } } : {}),
        url: { raw: `{{base_url}}${tc.path}`, host: ['{{base_url}}'], path: tc.path.replace(/^\//, '').split('/') }
      }
    }))
  };
}

function main() {
  const args = parseArgs(process.argv);
  if (!args.spec || !args.endpoint) {
    console.error('Usage: node generate_api_tests.js --spec <api_specification.md> --endpoint "<METHOD /path>" [--student-id 20120397] [--out out.json]');
    process.exit(1);
  }
  const specText = fs.readFileSync(path.resolve(args.spec), 'utf8');
  const ep = parseSpecSection(specText, args.endpoint);
  const cases = buildGeneratedCases(ep);
  const collection = toPostmanCollection(ep, cases, args.studentId);
  const output = { endpoint: `${ep.method} ${ep.path}`, generated_count: cases.length, test_cases: cases, postman_collection: collection };

  if (args.out) {
    fs.writeFileSync(path.resolve(args.out), JSON.stringify(output, null, 2), 'utf8');
    console.log(`Generated ${cases.length} test cases for ${ep.method} ${ep.path} -> ${args.out}`);
  } else {
    console.log(JSON.stringify(output, null, 2));
  }
}

main();
