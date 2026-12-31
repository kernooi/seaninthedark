import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import next from "next";

process.env.CONTENT_MODE = "fixtures";
const app = next({ dev: false });
await app.prepare();
const server = createServer(app.getRequestHandler());
server.listen(0, "127.0.0.1");
await once(server, "listening");
try {
  for (const [path, status] of [
    ["/", 200],
    ["/gallery", 200],
    ["/atlas?project=orion-wide", 200],
    ["/gallery/orion-wide", 404],
    ["/sample/orion-wide.jpg", 404],
  ]) {
    const res = await fetch("http://127.0.0.1:" + server.address().port + path);
    assert.equal(res.status, status, path);
    const body = await res.text();
    assert.doesNotMatch(
      body,
      /Synthetic alignment test|orion-core|Orion Wide Field|\/sample\/orion-wide-small/i,
    );
    console.log(status, path);
  }
} finally {
  server.close();
  await app.close();
}
