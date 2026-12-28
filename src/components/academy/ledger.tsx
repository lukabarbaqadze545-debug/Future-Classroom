import Link from "next/link";
import { getDictionary } from "@/lib/i18n/server";
import { rows } from "@/lib/academy/service";
import { Action } from "./ui";

export function Amount({ label }: { label: string }) {
  return (
    <label>
      {label} (₾)
      <input required name="amount" inputMode="decimal" pattern="[0-9]{1,6}([.,][0-9]{1,2})?" />
    </label>
  );
}

export async function Ledger({ page }: { page: number }) {
  const {
    dict: { academy: a },
    locale,
  } = await getDictionary();
  const fmt = new Intl.NumberFormat(locale === "ka" ? "ka-GE" : "en-GB", { style: "currency", currency: "GEL" });
  const money = (n: number) => fmt.format(n / 100);
  const date = (n: number) => new Date(n).toLocaleDateString(locale, { timeZone: "Asia/Tbilisi" });
  const { billed, paid } = rows<{ billed: number; paid: number }>(
    "SELECT coalesce((SELECT sum(amount) FROM invoices WHERE voided IS NULL),0) billed,coalesce((SELECT sum(amount) FROM payments WHERE voided IS NULL),0) paid",
  )[0];
  const invoices = rows<{ id: string; title: string; display_name: string; amount: number; created: number }>(
    "SELECT i.*,c.title,u.display_name FROM invoices i JOIN courses c ON c.id=i.course JOIN users u ON u.id=i.student WHERE i.voided IS NULL ORDER BY i.created DESC LIMIT 21 OFFSET ?",
    Math.min(1000000, (page - 1) * 20),
  );
  const payments = rows<{ id: string; amount: number; created: number; invoice: string }>(
    "SELECT * FROM payments WHERE voided IS NULL AND invoice IN (SELECT id FROM invoices WHERE voided IS NULL ORDER BY created DESC LIMIT 20 OFFSET ?)",
    Math.min(1000000, (page - 1) * 20),
  );
  return (
    <article id="ledger">
      <h2>{a.ledger}</h2>
      <p>{a.ledgerNote}</p>
      <div>
        {a.paid} · {money(paid)} / {a.due} · {money(billed - paid)}
      </div>
      {invoices.slice(0, 20).map((i) => {
        const receipts = payments.filter((p) => p.invoice === i.id);
        const due = i.amount - receipts.reduce((n, p) => n + p.amount, 0);
        return (
          <details key={i.id}>
            <summary>
              {date(i.created)} · {i.display_name} · {i.title} · {money(i.amount)} · {a.due} {money(due)}
            </summary>
            <code>{i.id}</code>
            {receipts.map((r) => (
              <Action key={r.id} name="voidPayment" id={r.id} label={a.void}>
                {date(r.created)} · {money(r.amount)} · {r.id}
              </Action>
            ))}
            {due > 0 && (
              <Action name="payment" id={i.id} label={a.payment}>
                <Amount label={a.payment} />
              </Action>
            )}
            {!receipts.length && <Action name="voidInvoice" id={i.id} label={a.void} />}
          </details>
        );
      })}
      {page > 1 && <Link href={"?ledger=" + (page - 1) + "#ledger"}>← {page - 1}</Link>}
      {invoices.length > 20 && <Link href={"?ledger=" + (page + 1) + "#ledger"}>{a.next} →</Link>}
    </article>
  );
}
