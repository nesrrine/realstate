"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Download, Printer } from "lucide-react";

// TODO: adaptez ce type / ces props à votre projet
type Visit = { id: string | number } & Record<string, unknown>;

export default function VisitPrint({ visit: v }: { visit: Visit }) {
  const [lang, setLang] = useState<"fr" | "ar">("fr");
  const [mounted, setMounted] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const sheetRef = useRef<HTMLDivElement>(null);

  // nécessaire pour le portail (document.body n'existe pas côté serveur)
  useEffect(() => setMounted(true), []);

  /* Téléchargement PDF */
  const handleDownloadPdf = async () => {
    if (!sheetRef.current) return;
    setIsDownloading(true);
    try {
      // import dynamique : html2pdf.js ne marche pas côté serveur (Next.js)
      const html2pdf = (await import("html2pdf.js")).default;

      // Objet sans annotation de type : "pagebreak" existe dans html2pdf.js
      // mais manque dans ses types, et une variable n'est pas soumise
      // au contrôle des propriétés en trop. Pas de "any" -> ESLint OK.
      const options = {
        margin: 0,
        filename: `visite-${v.id}-${lang}.pdf`,
        image: { type: "jpeg" as const, quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: {
          unit: "mm" as const,
          format: "a4",
          orientation: "portrait" as const,
        },
        pagebreak: { mode: ["css", "legacy"] },
      };

      await html2pdf().from(sheetRef.current).set(options).save();
    } catch (err) {
      console.error("Erreur génération PDF :", err);
    } finally {
      setIsDownloading(false);
    }
  };

  /* Contenu de la feuille (collez ici votre contenu existant) */
  const renderSheet = (forPrint: boolean) => (
    <div
      dir={lang === "ar" ? "rtl" : "ltr"}
      className="bg-white text-black"
      style={{
        width: "210mm",
        minHeight: "297mm",
        padding: forPrint ? "15mm" : 0,
        boxSizing: "border-box",
      }}
    >
      {/* ... VOTRE CONTENU EXISTANT DE LA FEUILLE ... */}
    </div>
  );

  /* Interface */
  return (
    <>
      {/* Aperçu écran */}
      <div className="mx-auto max-w-[210mm] bg-white p-10 print:hidden">
        <div className="mb-6 flex items-center justify-between print:hidden">
          <Link
            href={`/crm/visits/${v.id}`}
            className="px-4 py-2 text-sm text-muted-foreground hover:text-foreground"
          >
            ← Retour à la visite
          </Link>

          <div className="flex items-center gap-2">
            <div className="flex overflow-hidden rounded border text-sm">
              <button
                type="button"
                onClick={() => setLang("fr")}
                className={`px-3 py-2 ${
                  lang === "fr" ? "bg-primary text-white" : "bg-white"
                }`}
              >
                Français
              </button>
              <button
                type="button"
                onClick={() => setLang("ar")}
                className={`px-3 py-2 ${
                  lang === "ar" ? "bg-primary text-white" : "bg-white"
                }`}
              >
                العربية
              </button>
            </div>

            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isDownloading}
              className="flex items-center gap-2 rounded bg-green-600 px-4 py-2 text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Download className="h-4 w-4" />
              {isDownloading ? "Génération..." : "Télécharger PDF"}
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="flex items-center gap-2 rounded bg-primary px-4 py-2 text-white hover:bg-primary/90"
            >
              <Printer className="h-4 w-4" />
              Imprimer
            </button>
          </div>
        </div>

        {/* La référence cible uniquement la feuille (sans la barre de boutons) */}
        <div ref={sheetRef}>{renderSheet(false)}</div>
      </div>

      {/* Feuille imprimée */}
      {mounted &&
        createPortal(
          <div id="print-root">{renderSheet(true)}</div>,
          document.body,
        )}

      {/* Styles impression */}
      <style jsx global>{`
        #print-root {
          display: none;
        }
        @page {
          size: A4;
          margin: 0;
        }
        @media print {
          body > *:not(#print-root) {
            display: none !important;
          }
          #print-root {
            display: block !important;
          }
          html,
          body {
            background: white !important;
            margin: 0 !important;
            padding: 0 !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
        }
      `}</style>
    </>
  );
}