import { businessPath, partnerBlob, partnerDelete, partnerGet, partnerPost, saveRecord } from "../api/client";
import type { Client } from "./clients";

const base = (businessId: string) => businessPath(businessId, "clients");

export async function fetchClients(businessId: string): Promise<Client[]> {
  const result: Client[] = [];
  let after: string | null = null;
  do {
    const page: { clients: Client[]; next?: string | null } = await partnerGet(
      base(businessId) + "?limit=100&compact=1" + (after ? "&after=" + encodeURIComponent(after) : ""),
    );
    result.push(...page.clients);
    if (page.next && page.next === after) throw new Error("Invalid cursor");
    after = page.next ?? null;
  } while (after);
  return result.sort((a, b) => a.name.localeCompare(b.name, "az"));
}

export async function fetchClientDetail(businessId: string, id: string) {
  return (await partnerGet<{ client: Client }>(base(businessId) + "?detail=" + encodeURIComponent(id)))
    .client;
}
export async function saveClientRecord(
  businessId: string,
  client: Client,
  existing: boolean,
): Promise<Client> {
  const body = client as unknown as Record<string, unknown>;
  return (await saveRecord<{ client: Client }>(base(businessId), existing ? client.id : null, body)).client;
}

export async function deleteClientRecord(businessId: string, id: string): Promise<void> {
  await partnerDelete(`${base(businessId)}/${id}`);
}

export async function uploadClientFile(businessId: string, clientId: string, file: File): Promise<void> {
  const body = new FormData();
  body.append("file", file);
  await partnerPost(`${base(businessId)}/${clientId}/files`, body);
}

export async function getServerClientFile(
  businessId: string,
  clientId: string,
  fileId: string,
): Promise<Blob> {
  return partnerBlob(`${base(businessId)}/${clientId}/files/${fileId}`, "Faylı yükləmək mümkün olmadı.");
}

export async function sendClientMessage(businessId: string, clientId: string, text: string): Promise<Client> {
  return (await partnerPost<{ client: Client }>(`${base(businessId)}/${clientId}/messages`, { text })).client;
}
