import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto grid max-w-xl place-items-center px-4 py-32 text-center">
      <p className="font-mono text-sm text-ink-400">HTTP 404</p>
      <h1 className="mt-3 text-3xl font-semibold">Nothing to exploit here.</h1>
      <p className="mt-3 text-ink-300">This page doesn&apos;t exist. Directory brute-forcing won&apos;t help either.</p>
      <Link href="/" className="mt-8 rounded-xl bg-ink-100 px-5 py-2.5 font-medium text-ink-900 hover:bg-white">Back home</Link>
    </div>
  );
}
