import assert from "node:assert/strict";
import test from "node:test";

import { renderEmailContent } from "./email-content";

test("renders branded one-click unsubscribe links", () => {
  const content = renderEmailContent({
    text: "Welcome to TextFaker.",
    preferenceToken: "11111111-1111-4111-8111-111111111111",
    preferencesOrigin: "https://mail.textfaker.com/",
  });

  assert.match(
    content.text,
    /https:\/\/mail\.textfaker\.com\/manage\/11111111/
  );
  assert.match(
    content.html,
    /https:\/\/mail\.textfaker\.com\/unsubscribe\/11111111/
  );
  assert.equal(
    content.headers["List-Unsubscribe"],
    "<https://mail.textfaker.com/unsubscribe/11111111-1111-4111-8111-111111111111>"
  );
  assert.equal(
    content.headers["List-Unsubscribe-Post"],
    "List-Unsubscribe=One-Click"
  );
});
