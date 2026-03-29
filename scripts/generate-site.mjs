import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const briefPath = (() => {
  const i = args.indexOf("--brief");
  return i >= 0 ? args[i + 1] : "brief.example.json";
})();

function readJson(p) {
  return JSON.parse(fs.readFileSync(p, "utf8"));
}
function ensureDir(p) {
  fs.mkdirSync(path.dirname(p), { recursive: true });
}
function writeJson(p, obj) {
  ensureDir(p);
  fs.writeFileSync(p, JSON.stringify(obj, null, 2), "utf8");
}

function pickNav(pages) {
  const map = {
    inicio: { label: "Inicio", href: "/" },
    servicios: { label: "Servicios", href: "/servicios" },
    sobre: { label: "Sobre", href: "/sobre" },
    contacto: { label: "Contacto", href: "/contacto" }
  };
  return pages.map((k) => map[k]).filter(Boolean);
}

function titleCase(s) {
  return (s ?? "").toString().trim();
}

const brief = readJson(briefPath);

const site = {
  site: {
    name: brief.brand?.name ?? "Tu Marca",
    tagline: brief.brand?.tagline ?? "Propuesta de valor clara en una frase.",
    url: brief.brand?.url ?? "https://tudominio.com",
    language: "es",
    location: brief.business?.location ?? "España"
  },
  seo: {
    titleTemplate: `%s | ${brief.brand?.name ?? "Tu Marca"}`,
    defaultTitle: brief.brand?.name ?? "Tu Marca",
    defaultDescription: brief.brand?.tagline ?? "Web profesional para captar clientes.",
    ogImage: "/og-default.png"
  },
  integrations: brief.integrations ?? {},
  contact: brief.contact ?? { email: "hola@tumarca.com", phone: "", address: "" }
};

const navigation = {
  items: pickNav(brief.pages ?? ["inicio","servicios","sobre","contacto"]),
  cta: { label: "Pedir presupuesto", href: "/contacto" }
};

const goal = brief.goals?.primary ?? "leads";
const sector = brief.business?.sector ?? "Servicios";
const target = brief.business?.target ?? "tu cliente ideal";

// HOME (full base)
const home = {
  seo: { title: "Inicio", description: site.seo.defaultDescription },
  sections: [
    {
      type: "hero",
      kicker: sector,
      headline: site.site.tagline,
      subheadline: `Solución web enfocada a ${goal}. Diseñada para ${target}.`,
      primaryCta: { label: "Contactar", href: "/contacto" },
      secondaryCta: { label: "Servicios", href: "/servicios" }
    },
    {
      type: "features",
      title: "Qué consigues",
      items: [
        { title: "Claridad", text: "Estructura pensada para que el usuario entienda tu oferta." },
        { title: "Conversión", text: "CTAs y secciones orientadas al objetivo." },
        { title: "Velocidad", text: "Astro + base optimizada." }
      ]
    },
    {
      type: "services",
      title: "Servicios",
      items: [
        { title: "Web corporativa", text: "Presentación clara + captación de leads." },
        { title: "Landing", text: "Página de campaña enfocada a conversión." },
        { title: "Mejora/Rediseño", text: "Rendimiento, SEO base y estructura." }
      ]
    },
    {
      type: "steps",
      title: "Cómo trabajamos",
      items: [
        { title: "Brief", text: "Definimos objetivo, público y estructura." },
        { title: "Diseño + contenidos", text: "Copy y secciones orientadas a conversión." },
        { title: "Desarrollo + publicación", text: "Build, QA y despliegue." }
      ]
    },
    {
      type: "faq",
      title: "Preguntas frecuentes",
      items: [
        { q: "¿Cuánto tarda una web?", a: "Depende de páginas e integraciones. Una corporativa suele estar lista en 1–3 semanas." },
        { q: "¿Incluye mantenimiento?", a: "Se ofrece como opción mensual: actualizaciones, mejoras y soporte." },
        { q: "¿Se puede ampliar más adelante?", a: "Sí. La base está pensada para crecer sin rehacer todo." }
      ]
    },
    {
      type: "cta",
      title: "¿Empezamos?",
      text: "Cuéntame tu negocio y te preparo una propuesta clara.",
      cta: { label: "Pedir presupuesto", href: "/contacto" }
    }
  ]
};

const servicios = {
  seo: { title: "Servicios", description: `Servicios de ${site.site.name}` },
  sections: [
    {
      type: "services",
      title: "Servicios",
      items: [
        { title: "Web corporativa", text: "Estructura completa para negocio local o internacional." },
        { title: "Landing de campaña", text: "Optimizada para leads, anuncios y lanzamientos." },
        { title: "Mantenimiento", text: "Actualizaciones, seguridad y pequeñas mejoras mensuales." }
      ]
    },
    {
      type: "cta",
      title: "Pide presupuesto",
      text: "Dime qué necesitas y te respondo con un plan claro.",
      cta: { label: "Contactar", href: "/contacto" }
    }
  ]
};

const sobre = {
  seo: { title: "Sobre", description: `Sobre ${site.site.name}` },
  sections: [
    {
      type: "hero",
      kicker: "Sobre",
      headline: `Sobre ${site.site.name}`,
      subheadline: brief.business?.offer ?? "Qué hacemos y cómo ayudamos a tu negocio.",
      primaryCta: { label: "Contactar", href: "/contacto" },
      secondaryCta: { label: "Servicios", href: "/servicios" }
    },
    {
      type: "features",
      title: "Enfoque",
      items: [
        { title: "Práctico", text: "Solo lo que aporta valor." },
        { title: "Claro", text: "Sin tecnicismos innecesarios." },
        { title: "Orientado a negocio", text: "Objetivo y conversión primero." }
      ]
    }
  ]
};

const contacto = {
  seo: { title: "Contacto", description: `Contacta con ${site.site.name}` },
  sections: [
    {
      type: "contact",
      title: "Contacto",
      text: "Cuéntame tu caso (objetivo, sector, ejemplos de webs que te gusten).",
      email: site.contact.email,
      phone: site.contact.phone
    }
  ]
};

writeJson("src/data/site.json", site);
writeJson("src/data/navigation.json", navigation);
writeJson("src/data/pages/home.json", home);

// Genera páginas solo si están en el brief.pages (si existe)
const pages = new Set(brief.pages ?? []);
if (pages.has("servicios")) writeJson("src/data/pages/servicios.json", servicios);
if (pages.has("sobre")) writeJson("src/data/pages/sobre.json", sobre);
if (pages.has("contacto")) writeJson("src/data/pages/contacto.json", contacto);

console.log(`OK: generado desde ${briefPath}`);
