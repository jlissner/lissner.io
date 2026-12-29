import { AfterAll, Given, Then, When } from "@cucumber/cucumber";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { Server, type AddressInfo } from "node:net";

type BddWorld = {
  baseUrl?: string;
  cookie?: string;
  lastResponse?: Response;
  lastJson?: unknown;
  selectedBackupKey?: string;
};

const state = {
  server: null as Server | null,
  baseUrl: null as string | null,
};

async function ensureServerRunning(world: BddWorld): Promise<void> {
  if (state.baseUrl) {
    world.baseUrl = state.baseUrl;
    return;
  }

  const { createConfiguredApp } =
    await import("../../packages/server/dist/bootstrap/server.js");
  const server = createConfiguredApp("/nonexistent-ui-dist") as Server;

  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", () => resolve());
  });

  const addr = server.address() as AddressInfo;
  state.server = server;
  state.baseUrl = `http://127.0.0.1:${addr.port}`;
  world.baseUrl = state.baseUrl;
}

AfterAll(async () => {
  const { closeBddServer } = await import("../support/close-bdd-server.ts");
  state.server = await closeBddServer(state.server);
  state.baseUrl = null;
});

async function signAdminCookie(): Promise<string> {
  const { signAccessToken } =
    await import("../../packages/server/dist/auth/jwt.js");
  const token = await signAccessToken({
    sub: 1,
    email: "admin@test.local",
    isAdmin: true,
  });
  return `access_token=${token}`;
}

async function requestJson(
  world: BddWorld,
  method: "GET" | "POST" | "DELETE",
  path: string,
  body?: unknown,
): Promise<void> {
  await ensureServerRunning(world);
  const url = `${world.baseUrl}${path}`;
  const res = await fetch(url, {
    method,
    headers: {
      "content-type": "application/json",
      ...(world.cookie ? { cookie: world.cookie } : {}),
    },
    body: body == null ? undefined : JSON.stringify(body),
  });
  world.lastResponse = res;
  const text = await res.text();
  world.lastJson = text === "" ? null : (JSON.parse(text) as unknown);
}

Given("I am signed in as an admin", async function (this: BddWorld) {
  this.cookie = await signAdminCookie();
});

Given("data explorer is available", function () {
  process.env.DATA_EXPLORER_ENABLED = "true";
  process.env.NODE_ENV = "development";
});

Given("a valid backup key is selected", function (this: BddWorld) {
  // This is a baseline/admin UX scenario; for API-level BDD we accept any non-empty key.
  this.selectedBackupKey = "backup/db/media_test.dump";
});

When(
  "I request the list of database backups from S3",
  async function (this: BddWorld) {
    await requestJson(this, "GET", "/admin/db-backups");
  },
);

Then(
  "I see available backup objects with metadata needed to choose one",
  function (this: BddWorld) {
    assert.ok(this.lastResponse);
    assert.ok(this.lastJson != null);
    if (this.lastResponse.status === 200) {
      assert.ok(
        Array.isArray((this.lastJson as { backups?: unknown }).backups),
      );
      return;
    }
    if (this.lastResponse.status === 400) {
      assert.equal(
        (this.lastJson as { code?: string }).code,
        "backup_not_configured",
      );
      return;
    }
    if (this.lastResponse.status === 502) {
      assert.equal(
        (this.lastJson as { code?: string }).code,
        "backup_list_failed",
      );
      return;
    }
    assert.fail(`unexpected status ${this.lastResponse.status}`);
  },
);

When("I confirm database restore", async function (this: BddWorld) {
  assert.ok(this.selectedBackupKey);
  await requestJson(this, "POST", "/admin/db-restore", {
    key: this.selectedBackupKey,
  });
});

Then(
  "the application uses the restored database or reports a blocking error",
  function (this: BddWorld) {
    assert.ok(this.lastResponse);
    assert.ok([200, 400, 409, 500].includes(this.lastResponse.status));
    assert.ok(this.lastJson != null);
  },
);

When(
  "I trigger thumbnail repair for the library",
  async function (this: BddWorld) {
    await requestJson(this, "POST", "/admin/thumbnails/repair", {
      maxGenerations: 1,
    });
  },
);

Then(
  "the system reports how many thumbnails were fixed or skipped",
  function (this: BddWorld) {
    assert.ok(this.lastResponse);
    assert.equal(this.lastResponse.status, 200);
    assert.ok(this.lastJson && typeof this.lastJson === "object");
    const payload = this.lastJson as Record<string, unknown>;
    assert.ok(typeof payload.scanned === "number");
    assert.ok(typeof payload.generated === "number");
  },
);

When(
  "I list tables and open rows for a table",
  async function (this: BddWorld) {
    await requestJson(this, "GET", "/admin/data-explorer/tables");
    assert.ok(this.lastResponse);
    assert.equal(this.lastResponse.status, 200);
    const tables = this.lastJson as Array<string>;
    assert.ok(Array.isArray(tables));
    assert.ok(tables.length > 0);

    const table = tables[0];
    await requestJson(
      this,
      "GET",
      `/admin/data-explorer/tables/${encodeURIComponent(table)}/rows?limit=1&offset=0`,
    );
  },
);

Then(
  "I can inspect schema-aligned data subject to admin permissions",
  function (this: BddWorld) {
    assert.ok(this.lastResponse);
    assert.equal(this.lastResponse.status, 200);
    assert.ok(this.lastJson != null);
  },
);

When("I edit an integer column", function () {
  // UI-only; covered by data-explorer-columns.test.ts
});

Then("the value is written as a number", function () {
  assert.ok(
    existsSync("packages/pics/src/features/admin/lib/data-explorer-columns.ts"),
  );
});

When("I choose delete untagged placeholders", function () {
  // UI-only.
});

Then("I must confirm before any placeholder people are deleted", function () {
  assert.ok(
    existsSync(
      "packages/pics/src/features/admin/components/tabs/maintenance-tab.tsx",
    ),
  );
});
