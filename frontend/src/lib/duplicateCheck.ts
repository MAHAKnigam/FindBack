import { supabase } from "./supabase";

type SimilarReport = {
  id: string;
  title: string;
  description: string;
  date_lost_found: string;
  locations: { area_name: string } | null;
};

function words(value: string) {
  return new Set(
    value.toLowerCase().replace(/[^a-z0-9\\s]/g, " ").split(/\\s+/).filter(word => word.length > 2),
  );
}

export async function confirmNoDuplicateReport(input: {
  reportType: "lost" | "found";
  categoryId: string;
  title: string;
  area: string;
}) {
  const { data, error } = await supabase
    .from("item_reports")
    .select("id,title,description,date_lost_found,locations(area_name)")
    .eq("report_type", input.reportType)
    .eq("category_id", input.categoryId)
    .eq("status", "active")
    .limit(100);

  if (error) throw error;

  const titleWords = words(input.title);
  const area = input.area.trim().toLowerCase();
  const candidates = ((data ?? []) as unknown as SimilarReport[])
    .map(report => {
      const candidateWords = words(report.title);
      const overlap = [...titleWords].filter(word => candidateWords.has(word)).length;
      const similarity = titleWords.size ? overlap / titleWords.size : 0;
      const sameArea = (report.locations?.area_name ?? "").trim().toLowerCase() === area;
      return { report, similarity, sameArea };
    })
    .filter(item => item.similarity >= 0.5 || (item.similarity > 0 && item.sameArea))
    .sort((a, b) => Number(b.sameArea) - Number(a.sameArea) || b.similarity - a.similarity)
    .slice(0, 5);

  if (!candidates.length) return true;

  const details = candidates
    .map(({ report, sameArea }) => `• ${report.title} — ${report.locations?.area_name ?? "Area not specified"}${sameArea ? " (same area)" : ""}`)
    .join("\\n");

  return window.confirm(
    `We found reports that may be duplicates:\\n\\n${details}\\n\\nPlease check them before continuing. Submit your report anyway?`,
  );
}
