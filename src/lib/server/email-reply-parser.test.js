import assert from "node:assert/strict";
import test from "node:test";

import { extractLatestEmailReply } from "./email-reply-parser.js";

test("extracts latest reply from Gmail-style quoted chain", () => {
  const input = [
    "wuzzup",
    "",
    "On Thu, Mar 26, 2026 at 11:10 AM User Token <usertoken.polygon@gmail.com> wrote:",
    "> huray",
    "> ",
    "> On Thu, Mar 26, 2026 at 11:03 AM User Token <usertoken.polygon@gmail.com> wrote:",
    "> > hello world",
  ].join("\n");

  assert.equal(extractLatestEmailReply(input), "wuzzup");
});

test("extracts latest reply when quote header is inline on one line", () => {
  const input =
    "wuzzup On Thu, Mar 26, 2026 at 11:10 AM User Token <usertoken.polygon@gmail.com> wrote: > huray";

  assert.equal(extractLatestEmailReply(input), "wuzzup");
});

test("extracts latest reply when Gmail wraps quote header to next line", () => {
  const input = [
    "hi i have a queso question. how is it going",
    "On Thu, Mar 26, 2026 at 11:16 AM User Token <usertoken.polygon@gmail.com>",
    "wrote:",
    "",
    "> wuzzup",
  ].join("\n");

  assert.equal(extractLatestEmailReply(input), "hi i have a queso question. how is it going");
});

test("handles Outlook original message delimiter", () => {
  const input = [
    "Latest answer",
    "",
    "-----Original Message-----",
    "From: TextFaker <hello@textfaker.com>",
    "Sent: Thursday, March 26, 2026 10:53 AM",
    "Subject: Welcome to TextFaker",
  ].join("\n");

  assert.equal(extractLatestEmailReply(input), "Latest answer");
});

test("returns full body when there is no quoted history", () => {
  const input = ["Hello team,", "", "Thanks, this works now."].join("\n");
  assert.equal(extractLatestEmailReply(input), input);
});

test("returns empty when body contains only quoted thread", () => {
  const input = [
    "On Thu, Mar 26, 2026 at 11:10 AM User Token <usertoken.polygon@gmail.com> wrote:",
    "> hello",
  ].join("\n");

  assert.equal(extractLatestEmailReply(input), "");
});

test("parses real Resend payload text for 923563a5... (expected wtfffff)", () => {
  const input = [
    "wtfffff",
    "",
    "On Thu, Mar 26, 2026 at 10:53 AM TextFaker <hello@textfaker.com> wrote:",
    "> Hey User Token,",
    "> Welcome to TextFaker.",
  ].join("\n");

  assert.equal(extractLatestEmailReply(input), "wtfffff");
});

test("parses real Resend payload text for 77fc4ea8... (expected hello world)", () => {
  const input = [
    "hello world",
    "",
    "On Thu, Mar 26, 2026 at 10:54 AM User Token <usertoken.polygon@gmail.com>",
    "wrote:",
    "> hello",
  ].join("\n");

  assert.equal(extractLatestEmailReply(input), "hello world");
});

test("parses real Resend payload text for fc0a7ab3... (expected huray)", () => {
  const input = [
    "huray",
    "",
    "On Thu, Mar 26, 2026 at 11:03 AM User Token <usertoken.polygon@gmail.com>",
    "wrote:",
    "",
    "> hello world",
  ].join("\n");

  assert.equal(extractLatestEmailReply(input), "huray");
});

test("parses real Resend payload text for 20054eae... multiline body", () => {
  const input = [
    "hi",
    "",
    "i have a queso question.",
    "",
    "",
    "how is it going",
    "",
    "On Thu, Mar 26, 2026 at 11:16 AM User Token <usertoken.polygon@gmail.com>",
    "wrote:",
    "",
    "> wuzzup",
  ].join("\n");

  assert.equal(extractLatestEmailReply(input), "hi\n\ni have a queso question.\n\n\nhow is it going");
});
