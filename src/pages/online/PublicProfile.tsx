import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router";
import { stableId } from "@/features/marketplace/stableId";
import type { CatalogBusiness } from "@/features/marketplace/publicCatalog";
import Master from "../master";
import Salon from "../salon";
import Status from "../status";
type Result = {
  visit: string;
  listed: boolean;
  business: CatalogBusiness;
  kind: string;
  target: string;
  path: string;
};
export function ProfileBody({ business, kind, target }: Pick<Result, "business" | "target" | "kind">) {
  if (business.type === "individual")
    return <Master direct={business} target={stableId("server:" + business.id + ":individual")} />;
  return kind === "master" ? (
    <Master direct={business} target={stableId("server:" + target)} />
  ) : (
    <Salon
      direct={business}
      target={stableId("server:" + business.id)}
      initialBranch={kind === "branch" ? target : undefined}
    />
  );
}
export default function PublicProfile() {
  const { pathname, search } = useLocation();
  return <Loader key={pathname + search} path={pathname.slice(1)} search={search} />;
}
function Loader({ path, search }: { path: string; search: string }) {
  const [result, setResult] = useState<Result | null>();
  useEffect(() => {
    const ac = new AbortController();
    const query = new URLSearchParams({ path, src: new URLSearchParams(search).get("src") || "" });
    fetch("/api/v1/profile-link?" + query, { signal: ac.signal, headers: { Accept: "application/json" } })
      .then((r) => r.json())
      .then((r) => setResult(r.data ?? null))
      .catch(() => {
        if (!ac.signal.aborted) setResult(null);
      });
    return () => ac.abort();
  }, [path, search]);
  useEffect(() => {
    if (!result || path !== result.path) return;
    const b = result.business;
    try {
      sessionStorage.setItem("profileVisit:" + b.id, result.visit);
    } catch {
      /* private browsing */
    }
    const title = document.title;
    const name = (result.kind === "master" ? b.staff : result.kind === "branch" ? b.branches : []).find(
      (x) => x.id === result.target,
    )?.name;
    document.title = [name, b.name, "Zeyvo"].filter(Boolean).join(" · ");
    const url = location.origin + "/" + result.path;
    const canonical = document.createElement("link");
    canonical.rel = "canonical";
    canonical.href = url;
    const tags = Object.entries({
      "og:title": document.title,
      "og:url": url,
      "og:type": "website",
      "og:description": b.description || b.name,
      description: b.description || b.name,
      robots: result.listed ? "index,follow" : "noindex,nofollow",
    }).map(([key, value]) => {
      const el = document.createElement("meta");
      el.setAttribute(key.startsWith("og:") ? "property" : "name", key);
      el.content = value;
      return el;
    });
    document.head.append(canonical, ...tags);
    return () => {
      document.title = title;
      canonical.remove();
      tags.forEach((t) => t.remove());
    };
  }, [result, path]);
  if (result === undefined)
    return (
      <div className="mx-auto my-24 size-9 animate-spin rounded-full border-4 border-slate-100 border-t-lime-400" />
    );
  if (!result) return <Status />;
  if (path !== result.path)
    return <Navigate replace to={"/" + result.path + (path.startsWith("qr/") ? "?src=qr" : search)} />;
  return <ProfileBody {...result} />;
}
