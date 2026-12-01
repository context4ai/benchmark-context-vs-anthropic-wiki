import { captureFile, defineProject, kbPackage, source } from "@c4a/context";

const modules = [
  "10k-fy2022",
  "10k-fy2023",
  "10q-q1-2024",
  "8k-amended-agreement",
  "8k-closing",
  "8k-merger-announcement",
  "analyst-note",
  "data-provider-extract",
  "def14a-2024",
  "defm14a-merger-proxy",
];
const documents = modules.map(m => source(`20261201/${m}`, { type: "file" }));

export default defineProject({
  sources: documents,
  phases: documents.map(document => captureFile({ source: document })),
  packages: [
    kbPackage({
      name: "squarespace-dd-kb",
      template: {
        path: "src/package-templates/kb",
        vars: { displayName: "Squarespace take-private: due-diligence knowledge base" },
      },
    }),
  ],
});
