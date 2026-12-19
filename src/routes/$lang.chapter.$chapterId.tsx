import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import About from "@/components/portfolio/About";
import OriginStory from "@/components/portfolio/OriginStory";
import Projects from "@/components/portfolio/Projects";
import Skills from "@/components/portfolio/Skills";
import { UtilityControls } from "@/components/portfolio/UtilityControls";
import { useLanguage } from "@/context/language-context";

export const Route = createFileRoute("/$lang/chapter/$chapterId")({
  component: ChapterDetail,
});

const VIEWS = {
  about: About,
  origin: OriginStory,
  work: Projects,
  skills: Skills,
} as const;

function ChapterDetail() {
  const { chapterId } = Route.useParams();
  const { lang } = Route.useParams();
  const { t } = useLanguage();
  const View = VIEWS[chapterId as keyof typeof VIEWS];

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="pointer-events-none fixed inset-x-0 top-0 z-50 bg-gradient-to-b from-background/95 via-background/80 to-transparent px-4 pb-6 pt-4">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <Link
            to="/$lang"
            params={{ lang }}
            hash={chapterId}
            className="pointer-events-auto inline-flex items-center gap-2 rounded-full border border-input bg-black/85 px-4 py-2 font-mono-code text-xs uppercase tracking-widest text-white transition hover:border-moss hover:text-moss"
          >
            <ArrowLeft className="h-4 w-4" /> {t("btn_back")}
          </Link>

          <UtilityControls className="pointer-events-auto" />
        </div>
      </div>
      {View ? <View /> : <p className="p-20">404</p>}
    </main>
  );
}
