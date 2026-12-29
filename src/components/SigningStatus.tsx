// Admin badge: import { SigningStatus } from "@/components/SigningStatus";
// Usage in booking list/detail: <SigningStatus status={b.signingStatus} url={b.signingUrl} />
export function SigningStatus({ status, url }: { status?: string | null; url?: string | null }) {
  const map: Record<string, [string, string]> = {
    signed: ["✅ Signerad med BankID", "status-pill--confirmed"],
    pending: ["⏳ Väntar på BankID-signering", "status-pill--pending"],
    pending_config: ["Signering ej aktiverad", "status-pill--neutral"],
    error: ["⚠️ Signering misslyckades", "status-pill--cancelled"],
    rejected: ["Avvisad av kund", "status-pill--cancelled"],
    canceled: ["Signering avbruten", "status-pill--cancelled"],
    timedout: ["Signering utgången", "status-pill--cancelled"],
  };
  const [label, cls] = map[status || ""] || ["Ej signerad", "status-pill--neutral"];
  return <span className={`status-pill ${cls}`}>{label}{url && status === "pending" ? <> · <a href={url} target="_blank" rel="noreferrer">Signeringslänk</a></> : null}</span>;
}
