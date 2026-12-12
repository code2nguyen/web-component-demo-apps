import { auth, mail, db } from "#lib/server/auth.js";
import { PostgrestClient } from "@supabase/postgrest-js";
import { json } from "@sveltejs/kit";
import { z } from "zod";
import pino from "pino";
import { RateLimiterMemory } from "rate-limiter-flexible";
import { randomBytes } from "node:crypto";
const log = pino();
const limit = new RateLimiterMemory({ points: 8, duration: 60 });
const api = new PostgrestClient("http://127.0.0.1:3417", {
  headers: { authorization: "Bearer " + process.env.SERVICE_TOKEN },
});
const shows = () => api.from("shows");
const objects = () => api.from("objects");
/** @param {string} message */
const fail = (message, status = 400) => json({ message }, { status });
const title = z.string().trim().min(1).max(100);
const room = z.enum(["Gallery A", "Gallery B", "Gallery C"]);
const number = z.number().int().min(1).max(100000);
const uuid = z.guid();
const notes = z.string().max(4000);
const email = z.email();
const password = z.string().min(8).max(128);
/** @param {import("@sveltejs/kit").RequestEvent} event */
async function route({ params, request, url, getClientAddress }) {
  const { action = "" } = params,
    headers = request.headers;
  const post = request.method === "POST";
  const query = Object.fromEntries(url.searchParams);
  const body = post
    ? z.record(z.string(), z.unknown()).parse(await request.json())
    : {};
  if (
    post &&
    (!headers.get("content-type")?.startsWith("application/json") ||
      (headers.get("origin") && headers.get("origin") !== url.origin))
  )
    return fail("Invalid origin", 403);
  if (action === "health") {
    await db.query("select 1");
    await mail.verify();
    await shows().select("id").limit(1).throwOnError();
    return json({ postgres: true, mailpit: true, postgrest: true });
  }
  if (post && ["login", "forgot", "reset"].includes(action)) {
    const key =
      getClientAddress() +
      ":" +
      action +
      ":" +
      String(body.email || "")
        .trim()
        .toLowerCase();
    if (action !== "reset" && !(await limit.consume(key).catch(() => false)))
      return fail("Please wait a minute before trying again.", 429);
    if (action === "login") {
      const response = await auth.api.signInEmail({
        body: z.object({ email, password: z.string().max(128) }).parse(body),
        headers,
        asResponse: true,
      });
      if (!response.ok) return fail("Incorrect email or password.", 401);
      await limit.delete(key);
      return json(
        { ok: true },
        { headers: { "set-cookie": response.headers.get("set-cookie") ?? "" } },
      );
    }
    if (action === "forgot")
      await auth.api.requestPasswordReset({
        body: { email: email.parse(body.email) },
      });
    else
      await auth.api.resetPassword({
        body: {
          token: z.string().parse(body.token),
          newPassword: password.parse(body.password),
        },
      });
    return json({ ok: true });
  }
  const session = await auth.api.getSession({ headers });
  if (!session) return fail("Sign in again to continue.", 401);
  const { role, email: login } = session.user;
  if (!post) {
    if (action === "me") return json({ role, login });
    if (action === "shows")
      return json(
        (
          await shows()
            .select("id,title,status,version,starts,ends,rooms")
            .order("title")
            .throwOnError()
        ).data,
      );
    if (action === "show")
      return json(
        (
          await shows()
            .select()
            .eq("id", uuid.parse(query.id))
            .single()
            .throwOnError()
        ).data,
      );
    if (action === "object") {
      const id = number.parse(+query.id);
      const [object, history] = await Promise.all([
        objects().select().eq("id", id).single().throwOnError(),
        api
          .from("provenance")
          .select()
          .eq("id", id)
          .order("sequence", { ascending: false })
          .limit(150)
          .throwOnError(),
      ]);
      return json({ ...object.data, history: history.data });
    }
    if (action === "objects") {
      const offset =
        (z.coerce
          .number()
          .int()
          .min(1)
          .max(5000)
          .parse(query.page || 1) -
          1) *
        20;
      let q = objects().select("id,accession,title,maker,lender,price", {
        count: "exact",
      });
      if (query.q) {
        const term = z
          .string()
          .max(180)
          .parse(query.q)
          .normalize("NFD")
          .replace(/\p{M}/gu, "")
          .toLowerCase()
          .replace(/[\\%_*]/g, "\\$&");
        q = q.like("search", "%" + term + "%");
      }
      if (query.lender)
        q = q.eq(
          "lender",
          z.coerce.number().int().min(1).max(600).parse(query.lender),
        );
      if (query.sort) q = q.order("price", { ascending: query.sort === "asc" });
      const { data, count } = await q
        .order("id")
        .range(offset, offset + 19)
        .throwOnError();
      return json({ data, count });
    }
    return fail("Unknown page", 404);
  }
  if (action === "logout")
    return auth.api.signOut({ headers, asResponse: true });
  if (
    !["curator", "director"].includes(role) ||
    (["invite", "approve", "return"].includes(action) && role !== "director")
  )
    return fail("Permission denied", 403);
  if (action === "invite") {
    const address = email.parse(body.email);
    await auth.api.signUpEmail({
      body: {
        name: "Viewer",
        email: address,
        password: randomBytes(32).toString("hex"),
      },
    });
    await auth.api.requestPasswordReset({ body: { email: address } });
    return json({ ok: true });
  }
  if (action === "create") {
    const draft = z
      .object({
        id: uuid,
        title,
        starts: z.iso.date(),
        ends: z.iso.date(),
        notes,
        rooms: z.array(room).min(1),
      })
      .parse(body);
    if (draft.ends <= draft.starts) return fail("End must be after start.");
    const result = await shows().insert({
      ...draft,
      rooms: Object.fromEntries(draft.rooms.map((name) => [name, []])),
    });
    if (result.error && result.error.code !== "23505") throw result.error;
    return json({ id: draft.id });
  }
  const id = uuid.parse(body.id),
    version = number.parse(body.version);
  const { data: show } = await shows()
    .select()
    .eq("id", id)
    .single()
    .throwOnError();
  const conflict = () =>
    fail("This exhibition changed. Compare the latest copy.", 409);
  if (show.version !== version) return conflict();
  const { rooms } = show,
    items = Object.values(rooms).flat();
  /** @type {Partial<import("../../../lib/domain").Exhibition>} */
  const patch = { version: version + 1 };
  if (["approve", "return"].includes(action)) {
    if (show.status !== "Submitted") return conflict();
    patch.status = action === "approve" ? "Approved" : "Draft";
    patch.reason = action === "return" ? title.parse(body.reason) : "";
  } else {
    if (show.status !== "Draft") return fail("This show is locked.", 403);
    if (action === "submit") {
      if (!items.length) return fail("Add at least one object first.");
      patch.status = "Submitted";
    } else if (action === "notes") patch.notes = notes.parse(body.notes);
    else {
      const name = room.parse(body.room);
      /** @type {import("../../../lib/domain").Placement[]} */
      const list = rooms[name];
      if (!list) return fail("Unknown room");
      if (action === "add" || action === "remove") {
        const ids = new Set(z.array(number).min(1).max(100).parse(body.ids));
        if (action === "add") {
          for (const item of items) ids.delete(item.id);
          for (const id of ids) list.push({ id, label: "" });
        } else rooms[name] = list.filter((x) => !ids.has(x.id));
      } else if (action === "move") {
        const index = z
          .number()
          .int()
          .min(0)
          .max(list.length - 1);
        list.splice(
          index.parse(body.to),
          0,
          ...list.splice(index.parse(body.from), 1),
        );
      } else if (action === "label") {
        const item = list.find((x) => x.id === body.object);
        if (!item) return fail("Unknown object");
        item.label = title.parse(body.label);
      } else return fail("Unknown action");
      patch.rooms = rooms;
    }
  }
  const { data } = await shows()
    .update(patch)
    .eq("id", id)
    .eq("version", version)
    .select()
    .throwOnError();
  return data.length ? json(data[0]) : conflict();
}
/** @type {import("@sveltejs/kit").RequestHandler} */
const handle = async function (event) {
  try {
    return await route(event);
  } catch (e) {
    if (e instanceof z.ZodError || e instanceof SyntaxError)
      return fail("Check the entered values and try again.");
    if (e instanceof Error && "statusCode" in e && Number(e.statusCode) < 500)
      return fail("This link or address is invalid or expired.");
    log.error(
      {
        action: event.params.action,
        error: e instanceof Error ? e.message : "Server failure",
      },
      "Request failed",
    );
    return fail("Unable to complete the request. Please retry.", 500);
  }
};
export { handle as GET, handle as POST };
