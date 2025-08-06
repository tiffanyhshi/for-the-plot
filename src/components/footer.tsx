import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-auto py-6 border-t border-purple-200/60 dark:border-purple-800/60 bg-white/50 dark:bg-purple-950/50 backdrop-blur-sm">
      <div className="container mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 text-sm text-slate-600 dark:text-slate-400">
          <div className="flex items-center gap-1">
            <span>© {new Date().getFullYear()} For The Plot</span>
          </div>

          <div className="flex items-center gap-6">
            <Link
              href="/support"
              className="hover:text-purple-600 dark:hover:text-purple-400 transition-colors"
            >
              Support
            </Link>
            <Link
              href="/privacy"
              className="hover:text-purple-600 dark:hover:text-purple-400 transition-colors"
            >
              Privacy Policy
            </Link>
            <a
              href="mailto:fortheplot.social@gmail.com"
              className="hover:text-purple-600 dark:hover:text-purple-400 transition-colors"
            >
              Contact
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
