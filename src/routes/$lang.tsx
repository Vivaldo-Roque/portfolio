import { createFileRoute, notFound, Outlet, redirect } from "@tanstack/react-router";
import { useEffect } from "react";
import i18n, { SUPPORTED_LANGUAGES } from "@/lib/i18n";

const SUPPORTED = SUPPORTED_LANGUAGES as readonly string[];

export const Route = createFileRoute("/$lang")({
  beforeLoad: async ({ params, location }) => {
    const lower = params.lang.toLowerCase();
    if (!SUPPORTED.includes(lower)) {
      throw notFound();
    }
    if (params.lang !== lower) {
      const hash = location.hash ? location.hash.replace(/^#/, "") : undefined;
      throw redirect({ to: "/$lang", params: { lang: lower }, hash, replace: true });
    }
    if (i18n.language?.slice(0, 2).toLowerCase() !== lower) {
      await i18n.changeLanguage(lower);
    }
  },
  component: LangLayout,
});

function LangLayout() {
  const { lang } = Route.useParams();

  useEffect(() => {
    if (i18n.language?.slice(0, 2) !== lang) {
      i18n.changeLanguage(lang);
    }
  }, [lang]);

  return <Outlet />;
}
