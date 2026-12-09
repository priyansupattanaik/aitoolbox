export function Footer() {
  return (
    <footer className="border-t border-border-hairline">
      <div className="max-w-[1280px] mx-auto px-lg sm:px-xl lg:px-2xl py-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-sm">
        <span className="font-headline text-title-sm text-on-surface shrink-0 whitespace-nowrap">AI ToolBox</span>
        <span className="font-body text-body-sm text-on-surface-subtle">
          A directory of AI tools and resources. Free to browse, no sign-in.
        </span>
      </div>
    </footer>
  );
}
