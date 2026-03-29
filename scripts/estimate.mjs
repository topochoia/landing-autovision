import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
function arg(name, fallback = null) {
    const i = args.indexOf(name);
    return i >= 0 ? args[i + 1] : fallback;
}
function flag(name) {
    return args.includes(name);
}

const briefPath = arg("--brief", "brief.example.json");
const pricingPath = arg("--pricing", "pricing/pricing.es.json");
const outPath = arg("--out", null);
const vatOverride = arg("--vat", null);
const includePass = !flag("--no-pass");

function readJson(p) {
    return JSON.parse(fs.readFileSync(p, "utf8"));
}
function round(n, d = 2) {
    return Math.round(n * 10 ** d) / 10 ** d;
}
function fmtEUR(n) {
    return `${Number(n).toFixed(2)} €`;
}

const brief = readJson(briefPath);
const pricing = readJson(pricingPath);

const vatRate = vatOverride ? Number(vatOverride) : (pricing?.meta?.vat_rate_default ?? 0.21);
const rounding = pricing?.meta?.rounding ?? 2;

const pages = Array.isArray(brief.pages) ? brief.pages : [];
const billablePages = pages.filter((p) => !String(p).startsWith("legal_"));
const pagesCount = billablePages.length;

const integrations = brief.integrations ?? {};
const enabledIntegrations = Object.entries(integrations)
    .filter(([_, v]) => v && typeof v === "object" && v.enabled === true)
    .map(([k]) => k);

const assumptions = pricing.assumptions ?? {};
const includedPages = assumptions.included_pages ?? 4;
const extraPages = Math.max(0, pagesCount - includedPages);
const extraPagesFee = extraPages * (assumptions.extra_page_fee ?? 80);

const integrationFees = assumptions.integration_fees ?? {};
const integrationsFee = enabledIntegrations.reduce((sum, k) => sum + (integrationFees[k] ?? 0), 0);

function computePackage(pkg) {
    const oneOffItems = [...(pkg.one_off?.items ?? [])];
    if (extraPagesFee > 0) oneOffItems.push({ label: `Páginas extra (+${extraPages})`, amount: extraPagesFee });
    if (integrationsFee > 0) oneOffItems.push({ label: `Integraciones activas (${enabledIntegrations.join(", ")})`, amount: integrationsFee });

    const oneOffNet = oneOffItems.reduce((s, it) => s + Number(it.amount || 0), 0);
    const oneOffVAT = round(oneOffNet * vatRate, rounding);
    const oneOffGross = round(oneOffNet + oneOffVAT, rounding);

    const maintItems = [...(pkg.maintenance_monthly?.items ?? [])];
    const maintNet = maintItems.reduce((s, it) => s + Number(it.amount || 0), 0);
    const maintVAT = round(maintNet * vatRate, rounding);
    const maintGross = round(maintNet + maintVAT, rounding);

    return { oneOffItems, oneOffNet, oneOffVAT, oneOffGross, maintItems, maintNet, maintVAT, maintGross };
}

function mdTable(items) {
    const rows = items.map((it) => `| ${it.label} | ${fmtEUR(it.amount || 0)} |`);
    return ["| Concepto | Importe (sin IVA) |", "|---|---:|", ...rows].join("\n");
}

const title = `${brief.brand?.name ?? "Presupuesto"} — Estimación`;
const meta = [
    `- **Brief**: ${path.normalize(briefPath)}`,
    `- **Páginas**: ${pages.length} (facturables: ${pagesCount})${extraPages > 0 ? ` (incluye ${includedPages}, +${extraPages} extra)` : ""}`,
    `- **Integraciones activas**: ${enabledIntegrations.length ? enabledIntegrations.join(", ") : "ninguna"}`,
    `- **IVA**: ${(vatRate * 100).toFixed(0)}%`
].join("\n");

const pkgs = pricing.packages ?? [];
const computed = pkgs.map((pkg) => ({ pkg, calc: computePackage(pkg) }));

let md = `# ${title}\n\n${meta}\n\n`;
md += `> Nota: importes **orientativos**. Se ajustan según alcance real.\n\n`;

for (const { pkg, calc } of computed) {
    md += `## ${pkg.label}\n\n`;

    md += `### Desarrollo (pago único)\n\n`;
    md += mdTable(calc.oneOffItems) + "\n\n";
    md += `**Subtotal (sin IVA):** ${fmtEUR(round(calc.oneOffNet, rounding))}\n\n`;
    md += `**IVA:** ${fmtEUR(round(calc.oneOffVAT, rounding))}\n\n`;
    md += `**Total (con IVA):** ${fmtEUR(round(calc.oneOffGross, rounding))}\n\n`;

    md += `### Mantenimiento (mensual)\n\n`;
    md += mdTable(calc.maintItems) + "\n\n";
    md += `**Subtotal (sin IVA):** ${fmtEUR(round(calc.maintNet, rounding))}\n\n`;
    md += `**IVA:** ${fmtEUR(round(calc.maintVAT, rounding))}\n\n`;
    md += `**Total (con IVA):** ${fmtEUR(round(calc.maintGross, rounding))}\n\n`;
}

if (includePass && pricing.pass_through) {
    md += `## Costes externos habituales (orientativos)\n\n`;
    const dom = pricing.pass_through.domain_yearly ?? [];
    const host = pricing.pass_through.hosting_monthly ?? [];
    const email = pricing.pass_through.email_monthly ?? [];

    if (dom.length) md += `### Dominio (anual)\n\n${mdTable(dom)}\n\n`;
    if (host.length) md += `### Hosting (mensual)\n\n${mdTable(host)}\n\n`;
    if (email.length) md += `### Email (mensual)\n\n${mdTable(email)}\n\n`;
}

console.log(md);

if (outPath) {
    fs.writeFileSync(outPath, md, "utf8");
    console.log(`\nOK: escrito ${outPath}`);
}
