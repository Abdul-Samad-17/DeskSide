import { randomBytes, randomUUID } from "node:crypto";
import { test as base, expect, type BrowserContext, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required for end-to-end tests.`);
  return value;
}

if (process.env.ALLOW_DB_TESTS !== "dev") {
  throw new Error("Refusing end-to-end tests unless ALLOW_DB_TESTS=dev.");
}

const url = required("NEXT_PUBLIC_SUPABASE_URL");
const publishableKey = required("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
const options = { auth: { autoRefreshToken: false, persistSession: false } };

// The secret key stays in this Node process; the browser never receives it.
export const admin = createClient(url, required("SUPABASE_SECRET_KEY"), options);
export const publicClient = () => createClient(url, publishableKey, options);
export const DUMMY_CAPTCHA = "XXXX.DUMMY.TOKEN.XXXX";

export type Account = { email: string; password: string };
export const newAccount = (): Account => ({
  email: `e2e-${randomUUID()}@example.com`,
  password: `Aa1-${randomBytes(18).toString("base64url")}`,
});

/** Stands in for Cloudflare. Works because the dev project uses the Turnstile test secret. */
const turnstileStub = `
  (() => {
    const widgets = new Map(); let next = 0;
    const issue = (id) => setTimeout(() => widgets.get(id)?.callback("${DUMMY_CAPTCHA}"), 50);
    window.turnstile = {
      render: (_el, opts) => { const id = "w" + next++; widgets.set(id, opts); issue(id); return id; },
      reset: (id) => issue(id),
    };
  })();
`;

async function prepare(context: BrowserContext) {
  await context.route("https://challenges.cloudflare.com/**", (route) =>
    route.fulfill({ contentType: "application/javascript", body: turnstileStub }),
  );
  // Safety net: no test may trigger a real email.
  await context.route(/\/auth\/v1\/(signup|recover|resend|otp|magiclink)/, (route) => route.abort());
}

/** Answers a browser auth call locally, after letting the test do the real work through the admin API. */
export async function interceptAuth(page: Page, endpoint: "signup" | "recover" | "otp", work: () => Promise<void>) {
  const cors = {
    "access-control-allow-origin": "*",
    "access-control-allow-headers": "*",
    "access-control-allow-methods": "POST, OPTIONS",
  };
  await page.route(new RegExp(`/auth/v1/${endpoint}`), async (route) => {
    if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    await work();
    const body = endpoint === "signup" ? { id: randomUUID(), aud: "authenticated", identities: [] } : {};
    await route.fulfill({ status: 200, headers: cors, contentType: "application/json", body: JSON.stringify(body) });
  });
}

type Fixtures = {
  /** Call with a user id to have it deleted after the test, pass or fail. */
  track: (id: string) => void;
  confirmedAccount: Account;
};

export const test = base.extend<Fixtures>({
  context: async ({ context }, provide) => {
    await prepare(context);
    await provide(context);
  },
  track: async ({}, provide) => {
    const ids: string[] = [];
    await provide((id) => ids.push(id));
    for (const id of ids) {
      // Supabase will not delete a user who still owns files.
      for (const bucket of ["user-files", "vault-files"]) {
        const { data } = await admin.storage.from(bucket).list(id, { limit: 100 });
        if (data?.length) await admin.storage.from(bucket).remove(data.map((object) => `${id}/${object.name}`));
      }
      const { error } = await admin.auth.admin.deleteUser(id);
      // A test may already have deleted its own account.
      if (error && error.status !== 404) throw new Error(`Could not delete test user ${id}: ${error.message}`);
    }
  },
  confirmedAccount: async ({ track }, provide) => {
    const account = newAccount();
    const { data, error } = await admin.auth.admin.createUser({ ...account, email_confirm: true });
    if (error) throw new Error(`Could not create a test user: ${error.message}`);
    track(data.user.id);
    await provide(account);
  },
});

export async function signIn(page: Page, account: Account) {
  await page.goto("/sign-in");
  await page.getByLabel("Email address").fill(account.email);
  await page.getByLabel("Password", { exact: true }).fill(account.password);
  // The button is usable once the security check has issued its token.
  await page.waitForFunction(() => Boolean(window.turnstile));
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
}

export { expect };
