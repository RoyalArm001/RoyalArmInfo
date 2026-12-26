export function buildControlOpenApiSpec() {
  return {
    openapi: "3.1.0",
    info: {
      title: "RoyalArm Control API",
      version: "1.0.0",
      description:
        "Centralized administration, security, observability, and application management API for the RoyalArm ecosystem (sysadmin.royalarm.uk).",
    },
    servers: [{ url: "https://sysadmin.royalarm.uk" }],
    components: {
      securitySchemes: {
        AdminSessionCookie: {
          type: "apiKey",
          in: "cookie",
          name: "royalarm_admin",
        },
        ScopedBearerKey: {
          type: "http",
          scheme: "bearer",
          description: "Scoped service-to-service key prefixed with ractl_",
        },
      },
    },
    security: [{ AdminSessionCookie: [] }, { ScopedBearerKey: [] }],
    paths: {
      "/api/v1/dashboard": { get: { summary: "Global ecosystem metrics & range telemetry (24h, 7d, 30d, custom)" } },
      "/api/v1/apps": {
        get: { summary: "List all built-in and dynamically registered applications" },
        post: { summary: "Create or register an application in the dynamic registry" },
      },
      "/api/v1/apps/{id}": {
        get: { summary: "Get single application configuration and metadata" },
        patch: { summary: "Update application configuration, feature flags, or status" },
        delete: { summary: "Remove a dynamic application entry" },
      },
      "/api/v1/apps/{id}/health": {
        get: { summary: "Run deep HTTP, API, DB, and TLS check for an application" },
        post: { summary: "Trigger probe and persist sample in control_incidents" },
      },
      "/api/v1/apps/{id}/users": {
        get: { summary: "List users for an application (genealogy, haylingo, kinoarm)" },
        patch: { summary: "Update user status, role, or reset password" },
        delete: { summary: "Delete a user account (requires confirmation)" },
      },
      "/api/v1/apps/{id}/settings": {
        get: { summary: "Get application maintenance, registration, and feature flag settings" },
        put: { summary: "Persist application settings and synchronize ecosystem controls" },
      },
      "/api/v1/apps/{id}/analytics": {
        get: { summary: "Time-series latency/uptime history and application-level metrics" },
      },
      "/api/v1/apps/{id}/logs": {
        get: { summary: "Recent incident history and audit events scoped to an application" },
      },
      "/api/v1/apps/{id}/deployments": {
        get: { summary: "GitHub commit history and Cloudflare Worker deployments" },
        post: { summary: "Promote/rollback a Worker version when Cloudflare API token is configured" },
      },
      "/api/v1/users": {
        get: { summary: "Global User Directory with search, app filter, sort, pagination, and identity links" },
        post: { summary: "Create explicit cross-app identity mapping link" },
        patch: { summary: "Suspend/enable, update role, or reset password" },
        delete: { summary: "Delete user or identity mapping link" },
      },
      "/api/v1/sessions": {
        get: { summary: "List active and revoked admin sessions" },
        delete: { summary: "Revoke a single session or all other sessions" },
      },
      "/api/v1/security": {
        get: { summary: "Security posture, RBAC matrix, security events, rate limits, and API keys" },
        post: { summary: "Create/rotate scoped API key or clear rate limits" },
        delete: { summary: "Revoke a scoped API key" },
      },
      "/api/v1/databases": {
        get: { summary: "Live MySQL health, table sizes, Redis status, MongoDB legacy status, and Kino SQLite" },
        post: { summary: "Run idempotent Control v2 MySQL schema migration" },
      },
      "/api/v1/servers": { get: { summary: "Runtime metrics (Node version, memory, uptime) and host topology" } },
      "/api/v1/notifications": {
        get: { summary: "Push subscribers, email alert status, user requests, specialists, and announcements" },
        post: { summary: "Send Web Push broadcast" },
      },
      "/api/v1/backups": {
        get: { summary: "List recorded backup snapshots" },
        post: { summary: "Generate and record a safe non-secret ecosystem snapshot" },
      },
      "/api/v1/audit": { get: { summary: "Searchable, paginated administrator audit log" } },
      "/api/v1/settings": {
        get: { summary: "Global ecosystem settings, GitHub repos, and administrator configuration" },
        put: { summary: "Update global ecosystem controls and announcement" },
      },
      "/api/v1/stream": { get: { summary: "Server-Sent Events (SSE) live runtime telemetry stream" } },
      "/api/v1/ai": {
        get: { summary: "Claude AI connection status, models, usage, costs, tasks, approvals & security logs" },
        put: { summary: "Update Claude gateway budgets, models, tool permissions & emergency kill-switch" },
        post: { summary: "Create/run Claude tool task, approve/cancel restricted action task, or probe API" },
      },
      "/api/v1/haylingo": {
        get: { summary: "HayLingo users, CEFR A1-C2 vocabulary & lessons counts, and curriculum management" },
        post: { summary: "Upsert vocabulary batch, upsert lesson, or suspend/unsuspend HayLingo learner" },
        delete: { summary: "Delete a MySQL vocabulary entry by vocabId" },
      },
      "/api/v1/openapi": { get: { summary: "OpenAPI 3.1 JSON specification" } },
      "/api/v1/webhooks/github": { post: { summary: "HMAC-SHA256 verified GitHub push/deployment webhook" } },
    },
  };
}
