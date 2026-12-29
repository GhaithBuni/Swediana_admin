export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,#ccfbf1_0%,#f4f8f8_55%)] flex items-center justify-center">
      {children}
    </div>
  );
}
