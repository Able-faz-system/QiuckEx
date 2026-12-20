import { createQuickexClient } from "@quickex/api-client";
import type { paths } from "@quickex/api-client/schemas";
import { API_URL } from "../src/config/build";

/**
 * Low-level client for backend in-app notification read-state APIs.
 * Uses the shared typed OpenAPI client generated from docs/openapi.json.
 */
const API_BASE_URL = API_URL;

type InAppListResponse =
  paths["/notifications/in-app"]["get"]["responses"]["200"]["content"]["application/json"];
type InAppNotificationFromApi = paths["/notifications/in-app"]["get"]["responses"]["200"]["content"]["application/json"] extends (infer T)[]
  ? T
  : paths["/notifications/in-app"]["get"]["responses"]["200"]["content"]["application/json"] extends { data?: (infer T)[] | null }
    ? T
    : never;

export type InAppNotificationDto = InAppNotificationFromApi;

export interface FetchInAppOptions {
  page?: number;
  limit?: number;
}

function getClient() {
  return createQuickexClient({ baseUrl: API_BASE_URL.replace(/\/$/, "") });
}

function unwrapList(payload: InAppListResponse | undefined): InAppNotificationDto[] {
  if (!payload) return [];
  if (Array.isArray(payload)) return payload as InAppNotificationDto[];
  if (Array.isArray((payload as { data?: unknown[] }).data)) {
    return ((payload as { data: InAppNotificationDto[] }).data) ?? [];
  }
  return [];
}

export async function fetchInAppNotifications(
  publicKey: string,
  options: FetchInAppOptions = {},
): Promise<InAppNotificationDto[]> {
  const { page = 1, limit = 50 } = options;
  const client = getClient();
  const { data, error, response } = await client.GET("/notifications/in-app", {
    params: { query: { publicKey, page, limit } },
  });

  if (error || !response.ok) {
    throw new Error(
      (error as { message?: string } | undefined)?.message ||
        `Server error (${response.status})`,
    );
  }
  return unwrapList(data);
}

export async function markInAppNotificationRead(id: string): Promise<void> {
  const client = getClient();
  const { error, response } = await client.POST("/notifications/in-app/{id}/read", {
    params: { path: { id } },
  });
  if (error || !response.ok) {
    throw new Error(
      (error as { message?: string } | undefined)?.message ||
        `Server error (${response.status})`,
    );
  }
}

export async function markAllInAppNotificationsRead(publicKey: string): Promise<void> {
  const client = getClient();
  const { error, response } = await client.POST("/notifications/in-app/read-all", {
    params: { query: { publicKey } },
  });
  if (error || !response.ok) {
    throw new Error(
      (error as { message?: string } | undefined)?.message ||
        `Server error (${response.status})`,
    );
  }
}

export function countUnreadInAppNotifications(
  notifications: Array<{ read: boolean }>,
): number {
  return notifications.filter((notification) => !notification.read).length;
}
