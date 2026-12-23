import { test } from "node:test";
import assert from "node:assert/strict";
import { plandalf, createPlugin, element } from "./build/index.js";
import { source, slug } from "./build/values.js";
const plugin = createPlugin();
const settings = {
  get: async (key) => store[key],
  set: async (key, v) => (store[key] = v),
};
const store = {};
const buy = { _type: "plandalfBuy", link: "course" };
test("descriptor and editor", () => {
  assert.deepEqual(
    plandalf().portableTextBlocks,
    plugin.admin.portableTextBlocks,
  );
  assert.deepEqual(
    plandalf().portableTextBlocks.map((b) => b.fields[0].action_id),
    ["link", "link", "timer"],
  );
  assert.equal(plugin.routes.admin.permission, "plugins:manage");
});
test("host and slug boundaries", () => {
  for (const bad of [
    "evil.org",
    "shop.plandalf.dev.evil",
    "-x.plandalf.dev",
    "x.plandalf.dev/",
    'a".plandalf.dev',
    null,
  ])
    assert.equal(source(bad), "");
  for (const bad of [
    "bad link",
    "https://",
    "https://x/",
    "../x",
    "javascript:x",
    "a/b",
    'x"',
  ])
    assert.equal(slug(bad, true), "");
  assert.equal(slug("https://x/abc_2-3/?x=1", true), "abc_2-3");
  assert.equal(
    element({ ...buy, frame: "toString", timer: "../x" }, {}).frame,
    "modal",
  );
  assert.equal(element({ ...buy, link: "" }, {}), null);
  assert.equal(element(buy, { host: "bad" }), null);
  assert.equal(
    element({ ...buy, mode: "live" }, { mode: "test" }).mode,
    "live",
  );
  assert.equal(
    element({ _type: "plandalfTimer", timer: "end", frame: "bar" }, {}).frame,
    "bar",
  );
});
test("save validation", async () => {
  const save = (b) =>
    plugin.hooks["content:beforeSave"].handler({ content: { body: [b] } });
  await save(buy);
  for (const b of [
    { ...buy, link: "" },
    { _type: "plandalfCheckout", link: "../a" },
    { _type: "plandalfTimer", timer: "" },
  ]) {
    await assert.rejects(save(b), {
      name: "ContentSaveRejectedError",
      message: /Enter/,
    });
  }
});
test("private settings and fragments", async () => {
  const form = (values) =>
    plugin.routes.admin.handler({
      settings,
      input: { type: "form_submit", action_id: "save", values },
    });
  const fragments = (path) =>
    plugin.hooks["page:fragments"].handler({ page: { path } }, { settings });
  assert.equal(await fragments("/"), null);
  assert.equal(
    (await form({ host: "evil", mode: "live" })).toast.type,
    "error",
  );
  assert.equal(store.shop, undefined);
  assert.equal(
    (await form({ host: "shop.plandalf.dev", mode: "test", every: true })).toast
      .type,
    "success",
  );
  assert.equal((await fragments("/"))[0].async, true);
  assert.equal(await fragments("/_emdash/admin"), null);
  await plugin.hooks["plugin:deactivate"].handler({}, { settings });
  assert.equal(element(buy, store), null);
  await plugin.hooks["plugin:activate"].handler({}, { settings });
  assert.equal(element(buy, store.shop).mode, "test");
});
