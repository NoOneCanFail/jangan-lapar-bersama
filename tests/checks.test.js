import { describe, it, expect, vi } from "vitest";
import { createChecks } from "../src/checks.js";

const wait = ms => new Promise(r => setTimeout(r, ms));

describe("Haken der Einkaufsliste", () => {
  it("verliert bei langsamem Netz keinen schnell gesetzten Haken", async () => {
    let server = {};
    const c = createChecks({ save: async x => { await wait(20); server = x; }, onError: () => true });
    for (const k of ["a", "b", "c", "d"]) { c.set(k, true); await wait(5); }
    c.set("a", false);
    expect(c.current()).toEqual({ a: false, b: true, c: true, d: true }); // sofort sichtbar
    await c.flush();
    expect(server).toEqual({ a: false, b: true, c: true, d: true });
  });

  it("behält Haken ohne Netz und speichert sie später", async () => {
    let online = false, server = {};
    const onError = vi.fn(() => true);
    const c = createChecks({ save: async x => { if (!online) throw new Error("Failed to fetch"); server = x; }, onError, retryMs: 10 });
    await c.set("a", true);
    expect(onError).toHaveBeenCalled();
    expect(c.current()).toEqual({ a: true });
    online = true; await wait(40);
    expect(server).toEqual({ a: true });
  });

  it("nimmt den Haken zurück, wenn der Server ablehnt", async () => {
    const c = createChecks({ save: async () => { throw new Error("nein"); }, onError: () => false });
    await c.set("a", true);
    expect(c.current()).toEqual({});
  });

  it("überschreibt Gespeichertes nicht mit einer veralteten Antwort", async () => {
    const c = createChecks({ save: async () => {}, onError: () => true });
    const old = c.token();
    await c.set("a", true);
    c.loaded(old, {});
    expect(c.current()).toEqual({ a: true });
    c.loaded(c.token(), { b: true });
    expect(c.current()).toEqual({ b: true });
  });

  it("fängt nach dem Zurücksetzen leer an, auch wenn noch gespeichert wird", async () => {
    const c = createChecks({ save: () => wait(10), onError: () => true });
    const p = c.set("a", true);
    c.reset(); await p;
    expect(c.current()).toEqual({});
  });
});
