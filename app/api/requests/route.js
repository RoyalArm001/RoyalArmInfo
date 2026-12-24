import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { isAdmin } from "../../../lib/admin-auth";
import { callMainDb, isMainDbConfigured } from "../../../lib/main-db";
import { getRedis } from "../../../lib/redis";

const required = ["name", "phone", "location", "requestType", "service", "details"];

function clean(value, maxLength) {
  return String(value || "").trim().slice(0, maxLength);
}

export async function POST(request) {
  try {
    const body = await request.json();
    if (required.some((key) => !clean(body[key], 10_000))) {
      return NextResponse.json({ error: "Լրացրեք պարտադիր դաշտերը։" }, { status: 400 });
    }

    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const rateKey = `service-request-rate:${ip}`;
    const useMainDb = isMainDbConfigured();
    if (useMainDb) {
      const rl = await callMainDb("rate_limit.check", { key: rateKey, windowSec: 3600 });
      if ((rl.attempts || 0) > 10) {
        return NextResponse.json(
          { error: "Շատ հայտեր են ուղարկվել։ Փորձեք ավելի ուշ։" },
          { status: 429 },
        );
      }
    } else {
      const redis = getRedis();
      const attempts = await redis.incr(rateKey);
      if (attempts === 1) await redis.expire(rateKey, 3600);
      if (attempts > 10) {
        return NextResponse.json(
          { error: "Շատ հայտեր են ուղարկվել։ Փորձեք ավելի ուշ։" },
          { status: 429 },
        );
      }
    }

    const record = {
      id: randomUUID(),
      createdAt: new Date().toISOString(),
      status: "new",
      name: clean(body.name, 120),
      phone: clean(body.phone, 50),
      email: clean(body.email, 180),
      location: clean(body.location, 120),
      requestType: clean(body.requestType, 100),
      service: clean(body.service, 180),
      workFormat: clean(body.workFormat, 80),
      contactMethod: clean(body.contactMethod || "Հեռախոսազանգ", 50),
      urgency: clean(body.urgency, 100),
      preferredDate: clean(body.preferredDate, 40),
      budget: clean(body.budget, 100),
      details: clean(body.details, 3000),
    };

    if (useMainDb) {
      await callMainDb("service_requests.create", record);
    } else {
      const redis = getRedis();
      await redis.lpush("royalarm:service-requests", JSON.stringify(record));
      await redis.ltrim("royalarm:service-requests", 0, 9999);
    }

    const { notifyAppUsers } = await import("../../../lib/push");
    await notifyAppUsers({
      title: "IT Support",
      body: `New request from ${record.name}: ${record.service}`,
      url: "https://it.royalarm.uk/",
    });

    return NextResponse.json({ ok: true, id: record.id });
  } catch {
    return NextResponse.json(
      { error: "Տվյալների բազան միացված չէ կամ ժամանակավորապես անհասանելի է։" },
      { status: 503 },
    );
  }
}

export async function GET(request) {
  try {
    if (!isAdmin(request)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (isMainDbConfigured()) {
      const data = await callMainDb("service_requests.list", { limit: 500 });
      return NextResponse.json({ requests: data.requests || [] });
    }

    const items = await getRedis().lrange("royalarm:service-requests", 0, 499);
    return NextResponse.json({
      requests: items.map((item) => (typeof item === "string" ? JSON.parse(item) : item)),
    });
  } catch {
    return NextResponse.json({ error: "Database unavailable" }, { status: 503 });
  }
}
