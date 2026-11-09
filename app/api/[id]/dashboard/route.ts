// app/api/[id]/dashboard/route.ts  — MOCK pour les tests.
// Remplace les "NODE-UUID-*" par les vrais UUID de tes nodes.
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  await params;
  return Response.json({
    body: {
      grafloria: {
        columns: 24,
        static: false, // read-only dashboard
        options: { gap: 10, sizing: "grow", rowHeight: 80 },
        items: {
          1: {x:0, y:0, w: 20, h: 1},
          2: {x:0, y:1, w:12, h:1},
          3: {x:12, y:1, w:12, h:1},
          4: {x:0, y:3, w:3, h:6},
          11: {x:0, y:2, w:6, h:1},
          12: {x:6, y:2, w:6, h:1},
          10: {x:3, y:3, w:6, h:3},
          13: {x:3, y:6, w:6, h:3},
          14: {x:20, y:0, w:4, h:1},

        },
      },
      blocks: [
        { id: "1", logo: "N", name: "Name", description: "Name of the character", nodes: [] },
        { id: "14", logo: "", name: "Exp points", description: "", nodes: [] },
        { id: "2", logo: "C", name: "Class", description: "Class of the character", nodes: [] },
        { id: "3", logo: "R", name: "Race", description: "Race of the character", nodes: [] },
        { id: "4", logo: "S", name: "Stats", description: "", nodes: ["3e4ea0d2-1270-4816-bd30-e9f2108db35d", "5add1a83-bd43-4385-b04a-c3797138d684"] },
        { id: "10", logo: "S", name: "Save Throws", description: "", nodes: [] },
        { id: "11", logo: "~", name: "Inspiration", description: "", nodes: [] },
        { id: "12", logo: "+", name: "Mastery bonus", description: "", nodes: [] },
        { id: "13", logo: "?", name: "Abilities", description: "", nodes: [] },
      ],
      theme: {
        colors: {
          page: "#3d2807",
          panel: "#1f1502",
          accent: "#b3262d",
          text: "#f0dcae",
          highlight: "#e6c273",
          paper: "#ffffff",
          ink: "#2a1a14",
        },
        fonts: {
          body: "'Roboto Condensed', sans-serif",
          heading: "'Cinzel', serif",
          import: "https://fonts.googleapis.com/css2?family=Roboto+Condensed:wght@400;700&family=Cinzel:wght@600;700;900&display=swap",
        },
        // background: { image: "/images/parchment.jpg", overlay: "rgba(0,0,0,.45)", size: "cover", position: "center", fixed: true },
      },

    },
  });
}