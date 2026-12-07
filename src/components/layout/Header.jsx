export function Header({ totalTools, totalCategories, onBrandClick }) {
  return (
    <header>
      <div className="wrap bar">
        <a
          href="/"
          className="brand"
          onClick={(e) => {
            e.preventDefault();
            onBrandClick?.();
          }}
        >
          <img src="/aitoolsbox-logo.svg" alt="AI ToolBox logo" width={26} height={26} />
          <span className="wordmark">ai toolbox<i>.</i></span>
        </a>
        <span className="meta">
          <b>{totalTools == null ? "—" : totalTools}</b> tools&nbsp;&nbsp;—&nbsp;&nbsp;<b>{totalCategories == null ? "—" : totalCategories}</b> categories
          <span className="hide-s">&nbsp;&nbsp;—&nbsp;&nbsp;updated 06 dec 2026</span>
        </span>
      </div>
    </header>
  );
}
