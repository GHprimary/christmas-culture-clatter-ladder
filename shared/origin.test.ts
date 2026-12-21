import assert from "node:assert/strict";
import test from "node:test";
import { publicOrigin } from "./origin.ts";

test("join links follow the forwarding headers from a tunnel", () => {
  assert.equal(
    publicOrigin({
      host: "localhost:4173",
      proto: "http",
      forwardedHost: "party.trycloudflare.com",
      forwardedProto: "https",
    }),
    "https://party.trycloudflare.com",
  );
  assert.equal(publicOrigin({ host: "192.168.1.20:4173", proto: "http" }), "http://192.168.1.20:4173");
});
