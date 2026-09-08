import PublicShell from "../components/public/PublicShell";
export default function LegalPagesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <PublicShell>{children}</PublicShell>;
}
