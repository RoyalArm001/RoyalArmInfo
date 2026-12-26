import webpush from "web-push";
import { callMainDb, isMainDbConfigured } from "./main-db";
import { getRedis } from "./redis";

const vapidKey = "royalarm:vapid-keys";
const subscriptionKey = "royalarm:push-subscriptions";

function parseJson(value) {
  if (!value) return null;
  if (typeof value === "object") return value;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

async function getVapidKeys() {
  if (process.env.ROYALARM_IT_VAPID_PUBLIC_KEY && process.env.ROYALARM_IT_VAPID_PRIVATE_KEY) {
    return {
      publicKey: process.env.ROYALARM_IT_VAPID_PUBLIC_KEY,
      privateKey: process.env.ROYALARM_IT_VAPID_PRIVATE_KEY,
    };
  }

  if (isMainDbConfigured()) {
    const stored = await callMainDb("push.get_setting", { key: vapidKey });
    if (stored?.value?.publicKey && stored?.value?.privateKey) return stored.value;
    const generated = webpush.generateVAPIDKeys();
    await callMainDb("push.set_setting", { key: vapidKey, value: generated });
    return generated;
  }

  const redis = getRedis();
  const stored = parseJson(await redis.get(vapidKey));
  if (stored?.publicKey && stored?.privateKey) return stored;

  const generated = webpush.generateVAPIDKeys();
  await redis.set(vapidKey, generated);
  return generated;
}

function configure(keys) {
  webpush.setVapidDetails("mailto:royalarm001@gmail.com", keys.publicKey, keys.privateKey);
}

export async function getPushPublicKey() {
  const keys = await getVapidKeys();
  configure(keys);
  return keys.publicKey;
}

export async function savePushSubscription(subscription) {
  if (!subscription?.endpoint) throw new Error("Invalid subscription");
  if (isMainDbConfigured()) {
    await callMainDb("push.add_sub", { subscription });
    return;
  }
  await getRedis().sadd(subscriptionKey, JSON.stringify(subscription));
}

/**
 * @param {{ title?: string; body?: string; url?: string }} [options]
 */
export async function notifyAppUsers({ title, body, url = "https://it.royalarm.uk/" } = {}) {
  try {
    const keys = await getVapidKeys();
    configure(keys);
    const useMainDb = isMainDbConfigured();
    const subscriptions = useMainDb
      ? (await callMainDb("push.list_subs")).subscriptions || []
      : await getRedis().smembers(subscriptionKey);
    const payload = JSON.stringify({
      title: title || "IT Support",
      body: body || "You have a new update.",
      url,
    });

    await Promise.all(subscriptions.map(async (raw) => {
      const encoded = typeof raw === "string" ? raw : JSON.stringify(raw);
      const subscription = parseJson(raw);
      if (!subscription?.endpoint) return;
      try {
        await webpush.sendNotification(subscription, payload);
      } catch (error) {
        if (error?.statusCode === 404 || error?.statusCode === 410) {
          if (useMainDb) {
            await callMainDb("push.remove_sub", { endpoint: subscription.endpoint });
          } else {
            await getRedis().srem(subscriptionKey, encoded);
          }
        }
      }
    }));
  } catch {
    // Notifications are optional; never block the main request.
  }
}
