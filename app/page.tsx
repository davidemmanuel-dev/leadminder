import Link from "next/link";
import { Brand } from "@/components/brand";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col bg-slate-950 text-white">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-6">
        <Brand />
        <Link href="/login" className="text-sm font-medium text-slate-300 hover:text-white">
          Sign in
        </Link>
      </header>
      <section className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-6 pb-24">
        <p className="text-sm font-semibold uppercase tracking-wider text-violet-400">Never miss a lead</p>
        <h1 className="mt-4 max-w-2xl text-4xl font-bold leading-tight sm:text-5xl">
          Every enquiry, every follow-up, in one place.
        </h1>
        <p className="mt-6 max-w-xl text-lg text-slate-400">
          LeadMinder helps freelancers and small agencies keep track of clients, opportunities and
          the follow-ups that win work.
        </p>
        <div className="mt-10 flex flex-wrap gap-4">
          <Link
            href="/register"
            className="rounded-lg bg-violet-600 px-5 py-3 font-semibold hover:bg-violet-500"
          >
            Create your account
          </Link>
          <Link
            href="/login"
            className="rounded-lg border border-slate-700 px-5 py-3 font-semibold text-slate-200 hover:bg-slate-900"
          >
            Sign in
          </Link>
        </div>
      </section>
    </main>
  );
}
