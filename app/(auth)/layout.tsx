import { Brand } from "@/components/brand";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-page px-6 py-12 text-ink">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <Brand />
        </div>
        <div className="lm-reveal rounded-2xl border border-line bg-surface p-6 shadow-sm sm:p-8">{children}</div>
      </div>
    </main>
  );
}
