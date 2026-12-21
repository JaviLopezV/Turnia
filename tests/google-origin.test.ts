import test from "node:test";
import assert from "node:assert/strict";
import { googleStartRedirect } from "../app/lib/google-origin";

const path = "/api/customer/google/callback";
const callback = "https://turnia-topaz.vercel.app" + path;
const alias = "https://turnia-fvzo2bl0i-arrow-apps.vercel.app" + path;

test("business OAuth starts on the callback host before setting cookies", () => {
  const request = new URL(
    alias + "?start=ca&area=empresa&slug=yoga&code=x&state=y&next=bad",
  );
  const target = googleStartRedirect(request, callback);
  assert.equal(target?.href, callback + "?start=ca&area=empresa&slug=yoga");
  assert.equal(googleStartRedirect(target!, callback), null);
});

test("customer login preserves locale and callback codes never cross hosts", () => {
  assert.equal(
    googleStartRedirect(new URL(alias + "?start=en"), callback)?.href,
    callback + "?start=en",
  );
  assert.equal(
    googleStartRedirect(new URL(alias + "?code=x&state=y"), callback),
    null,
  );
});
