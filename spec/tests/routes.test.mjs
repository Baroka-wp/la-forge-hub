import test from 'node:test';
import assert from 'node:assert/strict';
import { registerApiRoutes } from '../../server/api-routes.mjs';

function collectRoutes() {
  const routes = [];
  const app = { use() {} };
  for (const method of ['get', 'post', 'put', 'patch', 'delete']) {
    app[method] = (path) => routes.push(`${method.toUpperCase()} ${path}`);
  }
  registerApiRoutes(app);
  return routes;
}

test('les routes des attestations restent publiées', () => {
  const routes = collectRoutes();
  for (const route of [
    'POST /api/attestations/lookup',
    'GET /api/attestations/file',
    'POST /api/attestations/support',
    'GET /api/admin/attestations',
    'POST /api/admin/attestations/import',
    'POST /api/login',
    'GET /api/me',
  ]) {
    assert.ok(routes.includes(route), `route absente : ${route}`);
  }
});

test('les anciennes parties du site ne sont plus servies', () => {
  const routes = collectRoutes();
  const removed = routes.filter((r) => /emonos|webinar|survey|crm|lessons|tracks|register|newsletter/.test(r));
  assert.deepEqual(removed, []);
});
