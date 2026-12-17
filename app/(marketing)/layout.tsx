export default function MarketingLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="surface-page flex min-h-dvh flex-col">
      {children}
    </div>
  );
}
