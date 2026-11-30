import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { projects, localizeProject } from "@/lib/projects";
import ProjectShowcase from "@/components/portfolio/ProjectShowcase";
import { useLanguage } from "../context/language-context";
import { useMemo } from "react";

export const Route = createFileRoute("/projects/$projectId")({
  component: ProjectRoute,
});

function ProjectRoute() {
  const { projectId } = Route.useParams();
  const navigate = useNavigate();
  const { t, language } = useLanguage();

  const rawProject = projects.find((p) => p.id === projectId);

  const project = useMemo(
    () => (rawProject ? localizeProject(rawProject, language) : null),
    [rawProject, language],
  );

  if (!project) {
    return (
      <div className="flex h-screen items-center justify-center bg-background text-foreground">
        <div className="text-center">
          <h1 className="text-4xl font-bold">{t("project_not_found") || "Projeto não encontrado"}</h1>
          <Link
            to="/"
            className="mt-4 inline-block rounded-full bg-moss px-6 py-3 font-semibold text-primary-foreground hover:bg-lime"
          >
            {t("back_to_projects") || "Voltar ao Início"}
          </Link>
        </div>
      </div>
    );
  }

  // Use the existing ProjectShowcase but wrap it in a full-screen div
  // and pass a navigation function to onClose
  return (
    <main className="h-screen w-screen bg-background text-foreground overflow-hidden">
      <ProjectShowcase
        project={project}
        onClose={() => navigate({ to: "/chapter/$chapterId", params: { chapterId: "work" } })}
      />
    </main>
  );
}

