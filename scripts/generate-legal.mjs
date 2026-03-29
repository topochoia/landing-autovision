import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const briefPath = args.includes("--brief") ? args[args.indexOf("--brief") + 1] : "brief.example.json";

function readJson(p) {
    return JSON.parse(fs.readFileSync(p, "utf8"));
}
function writeJson(p, obj) {
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, JSON.stringify(obj, null, 2), "utf8");
}

function profileToScenario(profile, salesModel, overrides = {}) {
    const base = {
        profile: profile || "leads",
        b2c: salesModel === "b2c",
        b2b: salesModel === "b2b",
        payments: false,
        ecommerce: false,
        booking: false,
        subscription: false,
        accounts: false,
        newsletter: false,
        analytics: false,
        ads: false,
        special_categories: false,
        minors: false
    };

    const p = (profile || "leads").toLowerCase();
    if (p === "services") {
        // nada extra por defecto
    } else if (p === "booking") {
        base.booking = true;
    } else if (p === "ecommerce") {
        base.payments = true;
        base.ecommerce = true;
        base.b2c = salesModel ? salesModel === "b2c" : true;
        base.b2b = salesModel === "b2b";
    } else if (p === "subscription") {
        base.payments = true;
        base.subscription = true;
    } else if (p === "mixed") {
        // mixed no asume: se define por overrides
    }

    return { ...base, ...(overrides || {}) };
}

const brief = readJson(briefPath);
const legalBrief = brief.legal ?? {};
const company = legalBrief.company ?? {};
const contact = brief.contact ?? {};

const profile = legalBrief.profile ?? "leads";
const salesModel = legalBrief.sales_model ?? "b2b";
const scenario = profileToScenario(profile, salesModel, legalBrief.features ?? {});

const legal = {
    company: {
        legal_name: company.legal_name ?? "[RAZON_SOCIAL]",
        trade_name: company.trade_name ?? (brief.brand?.name ?? "[NOMBRE_COMERCIAL]"),
        nif: company.nif ?? "[NIF/CIF]",
        address: company.address ?? "[DIRECCION_COMPLETA]",
        city: company.city ?? "[CIUDAD]",
        postal_code: company.postal_code ?? "[CP]",
        province: company.province ?? "[PROVINCIA]",
        country: company.country ?? "España",
        registry: company.registry ?? "[DATOS_REGISTRALES]"
    },
    contact: {
        email: contact.email ?? "[EMAIL_CONTACTO]",
        phone: contact.phone ?? "[TELEFONO]"
    },
    scenario,
    last_updated: new Date().toISOString().slice(0, 10)
};

writeJson("src/data/legal.json", legal);
console.log(`OK: legal.json generado (${legal.scenario.profile}) desde ${briefPath}`);
