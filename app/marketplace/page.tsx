"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { ListingDTO } from "@/lib/domain/types";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Field, Input, Textarea, Select } from "@/components/ui/Input";
import { EmptyState, ErrorState, CardSkeleton } from "@/components/ui/States";
import { useToast } from "@/components/ui/Toast";
import { apiGet, apiPost } from "@/lib/api-client";
import { formatMoney, timeAgo } from "@/lib/format";
import { MarketplaceIcon, PlusIcon, SearchIcon, PinIcon, XIcon, BellIcon } from "@/components/icons";

const CATEGORIES = ["All", "Vehicles", "Electronics", "Home & Garden", "Clothing", "Books & Media", "Sports", "Toys & Games", "Other"];
const CONDITIONS = ["New", "Like new", "Good", "Fair"];

type SavedSearch = { id: string; query: string; category: string; maxPriceMinor: number; matches: number; simulated: boolean };

export default function MarketplacePage() {
  const router = useRouter();
  const toast = useToast();
  const [listings, setListings] = useState<ListingDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("newest");
  const [savedOnly, setSavedOnly] = useState(false);
  const [selected, setSelected] = useState<ListingDTO | null>(null);
  const [sellOpen, setSellOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [alerts, setAlerts] = useState<SavedSearch[]>([]);
  const [msgText, setMsgText] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [sellCategory, setSellCategory] = useState("Other");
  const [condition, setCondition] = useState("Good");
  const [location, setLocation] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (category !== "All") params.set("category", category);
      if (sort !== "newest") params.set("sort", sort);
      if (savedOnly) params.set("saved", "1");
      const { data } = await apiGet<ListingDTO[]>(`/api/marketplace?${params.toString()}`);
      setListings(data);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load marketplace");
    } finally {
      setLoading(false);
    }
  }, [q, category, sort, savedOnly]);

  useEffect(() => { let cancelled = false; const t = setTimeout(() => { if (!cancelled) void load(); }, 0); return () => { cancelled = true; clearTimeout(t); }; }, [load]);

  async function toggleSave(l: ListingDTO) {
    try {
      const { data } = await apiPost<{ saved: boolean }>(`/api/marketplace/${l.id}/save`);
      setListings((prev) => prev.map((x) => (x.id === l.id ? { ...x, saved: data.saved } : x)));
      if (selected?.id === l.id) setSelected({ ...selected, saved: data.saved });
      toast(data.saved ? "Saved listing" : "Removed from saved");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not save listing", "error");
    }
  }

  async function createListing() {
    const p = Number.parseFloat(price);
    if (!title.trim() || Number.isNaN(p) || p < 0) { toast("Enter a title and a valid price", "error"); return; }
    setBusy(true);
    try {
      const { data } = await apiPost<{ listing: ListingDTO }>("/api/marketplace", {
        title: title.trim(), description: description.trim(), price: p, category: sellCategory, condition, location: location.trim(),
      });
      setListings((prev) => [data.listing, ...prev]);
      setSellOpen(false);
      setTitle(""); setDescription(""); setPrice(""); setLocation("");
      toast("Listing published");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not create listing", "error");
    } finally {
      setBusy(false);
    }
  }

  async function messageSeller() {
    if (!selected || !msgText.trim()) return;
    try {
      const { data } = await apiPost<{ chat: { id: string } }>(`/api/marketplace/${selected.id}/message`, { text: msgText.trim() });
      toast("Message sent to seller (simulated chat)");
      setMsgText("");
      setSelected(null);
      router.push(`/messages?chat=${data.chat.id}`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not message seller", "error");
    }
  }

  async function openAlerts() {
    setAlertsOpen(true);
    try {
      const { data } = await apiGet<SavedSearch[]>("/api/marketplace/alerts");
      setAlerts(data);
    } catch { setAlerts([]); }
  }

  async function createAlert() {
    if (!q.trim() && category === "All") { toast("Type a search term or pick a category first", "error"); return; }
    try {
      await apiPost("/api/marketplace/alerts", { query: q.trim() || category, category: category === "All" ? "" : category });
      toast("Saved search created — new matches will be flagged (simulated)");
      void openAlerts();
      void load();
    } catch (e) {
      toast(e instanceof Error ? e.message : "Could not save search", "error");
    }
  }

  async function deleteAlert(id: string) {
    try {
      await fetch(`/api/marketplace/alerts/${id}`, { method: "DELETE", credentials: "same-origin" });
      setAlerts((a) => a.filter((x) => x.id !== id));
      toast("Saved search removed");
    } catch {
      toast("Could not remove saved search", "error");
    }
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-4 pb-16 md:pb-4">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="flex items-center gap-2 text-2xl font-bold"><MarketplaceIcon size={28} className="text-accent" /> Marketplace</h1>
        <span className="rounded bg-bg-secondary-btn px-1.5 py-0.5 text-[11px] font-semibold text-text-secondary">SIMULATED</span>
        <div className="ml-auto flex gap-2">
          <Button variant="secondary" onClick={() => void openAlerts()}><BellIcon size={16} /> Saved searches</Button>
          <Button onClick={() => setSellOpen(true)}><PlusIcon size={16} /> Sell</Button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-52 flex-1">
          <SearchIcon size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search Marketplace" aria-label="Search Marketplace" className="w-full rounded-full bg-bg-input py-2.5 pl-9 pr-3 text-[15px] focus:outline-none" />
        </div>
        <Select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort listings" className="w-auto">
          <option value="newest">Newest first</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
        </Select>
        <button onClick={() => setSavedOnly((s) => !s)} aria-pressed={savedOnly} className={`rounded-md px-3 py-2 text-sm font-semibold ${savedOnly ? "bg-accent text-white" : "bg-bg-secondary-btn hover:bg-border-subtle"}`}>
          Saved items
        </button>
        <Button variant="ghost" onClick={() => void createAlert()}>Alert me for this search</Button>
      </div>

      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Categories">
        {CATEGORIES.map((c) => (
          <button key={c} onClick={() => setCategory(c)} aria-pressed={category === c} className={`rounded-full px-3 py-1.5 text-sm font-semibold ${category === c ? "bg-accent text-white" : "bg-bg-secondary-btn hover:bg-border-subtle"}`}>
            {c}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{[0, 1, 2, 3].map((i) => <CardSkeleton key={i} />)}</div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : listings.length === 0 ? (
        <EmptyState icon={<MarketplaceIcon size={40} />} title={savedOnly ? "No saved listings" : "No listings found"} message={savedOnly ? "Tap the bookmark on a listing to save it here." : "Try a different search or category — or be the first to sell something."} action={<Button onClick={() => setSellOpen(true)}>Sell an item</Button>} />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {listings.map((l) => (
            <button key={l.id} onClick={() => setSelected(l)} className="overflow-hidden rounded-lg border border-border-subtle bg-bg-panel text-left shadow-[var(--shadow-card)] hover:shadow-md" aria-label={`View listing ${l.title}`}>
              <span className="relative block h-36" style={{ background: `linear-gradient(135deg, hsl(${l.hue} 65% 55%), hsl(${(l.hue + 50) % 360} 65% 40%))` }}>
                {l.isNewMatch ? <span className="absolute left-2 top-2 rounded bg-accent px-1.5 py-0.5 text-[11px] font-bold text-white">New match</span> : null}
                <span className="absolute bottom-2 left-2 rounded bg-black/45 px-1.5 py-0.5 text-[11px] font-semibold text-white">{l.condition}</span>
              </span>
              <span className="block p-2.5">
                <span className="block text-[17px] font-bold">{formatMoney(l.priceMinor)}</span>
                <span className="block truncate text-sm">{l.title}</span>
                <span className="block truncate text-[13px] text-text-secondary">{l.location || "Local"} · {timeAgo(l.createdAt)}</span>
              </span>
            </button>
          ))}
        </div>
      )}

      <Modal open={!!selected} onClose={() => setSelected(null)} title={selected?.title ?? "Listing"} wide>
        {selected ? (
          <div className="flex flex-col gap-3">
            <div className="relative flex h-64 items-center justify-center rounded-lg" style={{ background: `linear-gradient(135deg, hsl(${selected.hue} 65% 55%), hsl(${(selected.hue + 50) % 360} 65% 40%))` }}>
              <span className="text-6xl font-bold text-white/85" aria-hidden="true">{selected.title.slice(0, 1)}</span>
              <span className="absolute bottom-2 left-2 rounded bg-black/50 px-1.5 py-0.5 text-[11px] font-semibold text-white">Simulated photo</span>
              {selected.isNewMatch ? <span className="absolute left-2 top-2 rounded bg-accent px-2 py-0.5 text-xs font-bold text-white">Matches your saved search</span> : null}
            </div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-2xl font-bold">{formatMoney(selected.priceMinor)}</p>
                <p className="text-[17px] font-semibold">{selected.title}</p>
                <p className="flex items-center gap-1 text-sm text-text-secondary"><PinIcon size={14} /> {selected.location || "Local pickup"} · {selected.condition} · {selected.category}</p>
                <p className="mt-0.5 text-sm text-text-secondary">Listed by {selected.sellerName} · {timeAgo(selected.createdAt)}</p>
              </div>
              <Button variant="secondary" onClick={() => void toggleSave(selected)}>{selected.saved ? "Saved" : "Save"}</Button>
            </div>
            {selected.description ? <p className="whitespace-pre-wrap text-[15px]">{selected.description}</p> : null}
            <div className="flex gap-2">
              <input value={msgText} onChange={(e) => setMsgText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") void messageSeller(); }} placeholder={`Message ${selected.sellerName}…`} aria-label="Message seller" className="flex-1 rounded-full bg-bg-input px-4 py-2.5 text-[15px] focus:outline-none" />
              <Button onClick={() => void messageSeller()} disabled={!msgText.trim()}>Send</Button>
            </div>
            <p className="text-xs text-text-muted">Messaging opens a simulated chat. No payment is processed in this reference clone.</p>
          </div>
        ) : null}
      </Modal>

      <Modal open={sellOpen} onClose={() => setSellOpen(false)} title="Create listing">
        <div className="flex flex-col gap-3">
          <Field label="Title" htmlFor="sell-title"><Input id="sell-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What are you selling?" maxLength={140} /></Field>
          <Field label="Price (USD)" htmlFor="sell-price"><Input id="sell-price" type="number" min="0" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="0.00" /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Category" htmlFor="sell-cat">
              <Select id="sell-cat" value={sellCategory} onChange={(e) => setSellCategory(e.target.value)}>
                {CATEGORIES.slice(1).map((c) => <option key={c} value={c}>{c}</option>)}
              </Select>
            </Field>
            <Field label="Condition" htmlFor="sell-cond">
              <Select id="sell-cond" value={condition} onChange={(e) => setCondition(e.target.value)}>
                {CONDITIONS.map((c) => <option key={c} value={c}>{c}</option>)}
              </Select>
            </Field>
          </div>
          <Field label="Location" htmlFor="sell-loc"><Input id="sell-loc" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="City" maxLength={80} /></Field>
          <Field label="Description" htmlFor="sell-desc"><Textarea id="sell-desc" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} placeholder="Details, flaws, what's included…" maxLength={1500} /></Field>
          <Button onClick={() => void createListing()} loading={busy} disabled={!title.trim() || !price} className="w-full">Publish listing</Button>
          <p className="text-center text-xs text-text-muted">Photos are simulated gradient cards in this reference clone.</p>
        </div>
      </Modal>

      <Modal open={alertsOpen} onClose={() => setAlertsOpen(false)} title="Saved searches & alerts">
        <div className="flex flex-col gap-2">
          <p className="text-sm text-text-secondary">New listings matching your saved searches are flagged with a “New match” badge. Matching is simulated on read.</p>
          {alerts.length === 0 ? (
            <p className="py-4 text-center text-sm text-text-secondary">No saved searches yet. Search above, then choose “Alert me for this search”.</p>
          ) : alerts.map((a) => (
            <div key={a.id} className="flex items-center gap-2 rounded-md border border-border-subtle p-3">
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">“{a.query}”{a.category ? ` in ${a.category}` : ""}</p>
                <p className="text-[13px] text-text-secondary">{a.matches} current match{a.matches === 1 ? "" : "es"} · simulated alerts</p>
              </div>
              <button onClick={() => void deleteAlert(a.id)} aria-label={`Remove saved search ${a.query}`} className="rounded-full p-1.5 hover:bg-bg-hover"><XIcon size={16} /></button>
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
}
